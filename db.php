<?php
session_start();

// اتصال قاعدة البيانات
$host = "localhost";
$dbname = "projects_db";
$user = "root";
$pass = "";

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die(json_encode(["status"=>"error","message"=>"Connection failed: " . $e->getMessage()]));
}

$action = $_POST['action'] ?? $_GET['action'] ?? '';

// ✅ جلب بيانات المستخدم الحالي من الـ session
if ($action === 'get_profile') {

    if (!isset($_SESSION['user_id'])) {
        echo json_encode(["status" => "guest"]);
        exit;
    }

    $uid = $_SESSION['user_id'];

    $stmt = $pdo->prepare("SELECT id, name, email, address, type FROM users WHERE id = ?");
    $stmt->execute([$uid]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        echo json_encode(["status" => "success", "user" => $user]);
    } else {
        echo json_encode(["status" => "error", "message" => "المستخدم غير موجود"]);
    }
    exit;
}


if($action=="register"){
    $name = $_POST['name'] ?? '';
    $email = $_POST['email'] ?? '';
    $password = $_POST['password'] ?? '';
    $address = $_POST['address'] ?? '';
    $type = $_POST['type'] ?? '';

    if($name && $email && $password && $type){
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("INSERT INTO users (name,email,password,address,type) VALUES (?,?,?,?,?)");
        try {
            $stmt->execute([$name,$email,$hash,$address,$type]);
            $id = $pdo->lastInsertId();
            echo json_encode(["status"=>"success","message"=>"تم التسجيل",
                "user"=>["id"=>$id,"name"=>$name,"email"=>$email,"address"=>$address,"type"=>$type]]);
        } catch(PDOException $e){
            echo json_encode(["status"=>"error","message"=>"الايميل مستخدم بالفعل"]);
        }
    } else echo json_encode(["status"=>"error","message"=>"املأ كل الحقول"]);
    exit;
}

// تسجيل دخول
if($action=="login"){
    $email = $_POST['email'] ?? '';
    $password = $_POST['password'] ?? '';
    $stmt = $pdo->prepare("SELECT * FROM users WHERE email=?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if($user && password_verify($password, $user['password'])){
        $_SESSION['user_id'] = $user['id'];
        $_SESSION['user_type'] = $user['type'];
        echo json_encode(["status"=>"success","message"=>"تم تسجيل الدخول",
            "user"=>["id"=>$user['id'],"name"=>$user['name'],"email"=>$user['email'],
                     "address"=>$user['address'],"type"=>$user['type']]]);
    } else echo json_encode(["status"=>"error","message"=>"الايميل أو كلمة المرور غير صحيحة"]);
    exit;
}

// حفظ طرق التواصل في ملف المستخدم
if ($action === 'save_contact') {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(["status" => "error", "message" => "يجب تسجيل الدخول"]);
        exit;
    }

    $uid      = $_SESSION['user_id'];
    $whatsapp = $_POST['whatsapp'] ?? '';
    $facebook = $_POST['facebook'] ?? '';
    $phone    = $_POST['phone']    ?? '';
    $location = $_POST['location'] ?? '';

    $stmt = $pdo->prepare("
        UPDATE users 
        SET whatsapp = ?, facebook = ?, phone = ?, location = ?
        WHERE id = ?
    ");
    $stmt->execute([$whatsapp, $facebook, $phone, $location, $uid]);

    echo json_encode(["status" => "success", "message" => "تم تحديث طرق التواصل"]);
    exit;
}

if ($action === 'update_profile') {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(["status" => "error", "message" => "غير مسجل دخول"]);
        exit;
    }
    $uid     = (int)$_SESSION['user_id'];
    $name    = trim($_POST['name'] ?? '');
    $email   = trim($_POST['email'] ?? '');
    $address = trim($_POST['address'] ?? '');
    $type    = $_POST['type'] ?? 'buyer';
    if ($name === '' || $email === '') {
        echo json_encode(["status" => "error", "message" => "الاسم والبريد مطلوبين"]);
        exit;
    }
    if ($type !== 'buyer' && $type !== 'seller') {
        $type = 'buyer';
    }
    $check = $pdo->prepare("SELECT id FROM users WHERE email = ? AND id <> ?");
    $check->execute([$email, $uid]);
    if ($check->fetch()) {
        echo json_encode(["status" => "error", "message" => "هذا البريد مستخدم بالفعل"]);
        exit;
    }
    $stmt = $pdo->prepare("UPDATE users SET name = ?, email = ?, address = ?, type = ? WHERE id = ?");
    $stmt->execute([$name, $email, $address, $type, $uid]);
    $_SESSION['user_type'] = $type;
    $stmt2 = $pdo->prepare("SELECT id, name, email, address, type FROM users WHERE id = ?");
    $stmt2->execute([$uid]);
    $user = $stmt2->fetch(PDO::FETCH_ASSOC);
    echo json_encode(["status" => "success", "user" => $user]);
    exit;
}

// إضافة مشروع جديد من صاحب مشروع
if($action == "add_project"){
    if(!isset($_SESSION['user_id']) || ($_SESSION['user_type'] ?? '') !== 'seller'){
        echo json_encode(["status"=>"error","message"=>"هذه العملية مخصصة لأصحاب المشاريع فقط"]);
        exit;
    }
    $price = $_POST['price'] ?? 0;
    $userId      = $_SESSION['user_id'];
    $name        = $_POST['name']        ?? '';
    $description = $_POST['description'] ?? '';
    if(!$name){
        echo json_encode(["status"=>"error","message"=>"يجب إدخال اسم المشروع"]);
        exit;
    }
    $imagePaths = [];
    if(!empty($_FILES['images']['name'][0])) {
        $uploadDir = 'uploads/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }
        foreach($_FILES['images']['name'] as $index => $fileName){
            $tmpName = $_FILES['images']['tmp_name'][$index];
            if(!$tmpName) continue;

            $ext     = pathinfo($fileName, PATHINFO_EXTENSION);
            $newName = uniqid('proj_', true) . '.' . $ext;
            $dest    = $uploadDir . $newName;

            if (move_uploaded_file($tmpName, $dest)) {
                $imagePaths[] = $dest;
            }
        }
    }
    $imagesJson = json_encode($imagePaths, JSON_UNESCAPED_UNICODE);
    $stmt = $pdo->prepare("INSERT INTO projects (user_id,name,description,images,price) VALUES (?,?,?,?,?)");
    $stmt->execute([$userId,$name,$description,$imagesJson,$price]);

    echo json_encode(["status"=>"success","message"=>"تم حفظ المشروع"]);
    exit;
}
if($action=="get_projects"){
    $stmt = $pdo->query("SELECT * FROM projects");
    $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach($projects as &$p){
        $p['images'] = json_decode($p['images'],true) ?? [];
    }
    echo json_encode($projects);
    exit;
}
if($action=="get_my_projects"){
    if(!isset($_SESSION['user_id']) || ($_SESSION['user_type'] ?? '') !== 'seller'){
        echo json_encode([]);
        exit;
    }
    $userId = $_SESSION['user_id'];
    $stmt = $pdo->prepare("SELECT * FROM projects WHERE user_id = ?");
    $stmt->execute([$userId]);
    $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach($projects as &$p){
        $p['images'] = json_decode($p['images'],true) ?? [];
    }
    echo json_encode($projects);
    exit;
}
if ($action === 'get_project') {
    $projectId = $_GET['project_id'] ?? 0;
    if (!$projectId) {
        echo json_encode(["status" => "error", "message" => "معرّف المشروع مفقود"]);
        exit;
    }
    $stmt = $pdo->prepare("
      SELECT 
    p.id,
    p.name,
    p.description,
    p.images,
    p.price,
    u.name AS seller_name,
    u.email AS seller_email,
    u.address AS seller_address,
    u.phone AS seller_phone,
    u.whatsapp AS seller_whatsapp,
    u.facebook AS seller_facebook
    FROM projects p
    JOIN users u ON p.user_id = u.id
    WHERE p.id = ?

    ");
    $stmt->execute([$projectId]);
    $project = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$project) {
        echo json_encode(["status" => "error", "message" => "المشروع غير موجود"]);
        exit;
    }
    $project['images'] = json_decode($project['images'], true) ?? [];

    echo json_encode(["status" => "success", "project" => $project]);
    exit;
}
if ($action == "delete_project") {
    if (!isset($_SESSION['user_id']) || ($_SESSION['user_type'] ?? '') !== 'seller') {
        echo json_encode(["status" => "error", "message" => "هذه العملية مخصصة لأصحاب المشاريع فقط"]);
        exit;
    }
    $userId    = $_SESSION['user_id'];
    $projectId = $_POST['project_id'] ?? 0;
    $stmt = $pdo->prepare("DELETE FROM projects WHERE id = ? AND user_id = ?");
    $stmt->execute([$projectId, $userId]);
    echo json_encode(["status" => "success", "message" => "تم حذف المشروع"]);
    exit;
}
if ($action === 'get_project') {
    $projectId = $_GET['project_id'] ?? 0;
    if (!$projectId) {
        echo json_encode(["status" => "error", "message" => "معرّف المشروع مفقود"]);
        exit;
    }
    $stmt = $pdo->prepare("
        SELECT 
            p.id,
            p.name,
            p.description,
            p.images,
            u.name   AS seller_name,
            u.email  AS seller_email,
            u.address AS seller_address
        FROM projects p
        JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
    ");
    $stmt->execute([$projectId]);
    $project = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$project) {
        echo json_encode(["status" => "error", "message" => "المشروع غير موجود"]);
        exit;
    }
    $project['images'] = json_decode($project['images'], true) ?? [];

    echo json_encode(["status" => "success", "project" => $project]);
    exit;
}
if($action=="add_cart"){
    if(!isset($_SESSION['user_id'])){ echo json_encode(["status"=>"error","message"=>"يجب تسجيل الدخول"]); exit; }
    $userId = $_SESSION['user_id'];
    $projectId = $_POST['project_id'] ?? 0;
    $quantity = $_POST['quantity'] ?? 1;
    $stmt = $pdo->prepare("SELECT * FROM cart WHERE user_id=? AND project_id=?");
    $stmt->execute([$userId,$projectId]);
    $item = $stmt->fetch(PDO::FETCH_ASSOC);
    if($item){
        $stmt = $pdo->prepare("UPDATE cart SET quantity=quantity+? WHERE user_id=? AND project_id=?");
        $stmt->execute([$quantity,$userId,$projectId]);
    } else {
        $stmt = $pdo->prepare("INSERT INTO cart (user_id,project_id,quantity) VALUES (?,?,?)");
        $stmt->execute([$userId,$projectId,$quantity]);
    }
    echo json_encode(["status"=>"success","message"=>"تمت الإضافة للسلة"]);
    exit;
}
if ($action == "remove_cart") {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(["status" => "error", "message" => "يجب تسجيل الدخول"]);
        exit;
    }
    $userId    = $_SESSION['user_id'];
    $projectId = $_POST['project_id'] ?? 0;
    $stmt = $pdo->prepare("DELETE FROM cart WHERE user_id = ? AND project_id = ?");
    $stmt->execute([$userId, $projectId]);

    echo json_encode(["status" => "success", "message" => "تم حذف المنتج من السلة"]);
    exit;
}
if($action=="add_fav"){
    if(!isset($_SESSION['user_id'])){ 
        echo json_encode(["status"=>"error","message"=>"يجب تسجيل الدخول"]); 
        exit; 
    }
    $userId    = $_SESSION['user_id'];
    $projectId = $_POST['project_id'] ?? 0;

    $stmt = $pdo->prepare("SELECT * FROM favorites WHERE user_id=? AND project_id=?");
    $stmt->execute([$userId,$projectId]);
    $fav = $stmt->fetch(PDO::FETCH_ASSOC);

    if($fav){
        $stmt = $pdo->prepare("DELETE FROM favorites WHERE user_id=? AND project_id=?");
        $stmt->execute([$userId,$projectId]);
        echo json_encode(["status"=>"success","message"=>"تمت الإزالة من المفضلة","mode"=>"removed"]);
    } else {
        $stmt = $pdo->prepare("INSERT INTO favorites (user_id,project_id) VALUES (?,?)");
        $stmt->execute([$userId,$projectId]);
        echo json_encode(["status"=>"success","message"=>"تمت الإضافة للمفضلة","mode"=>"added"]);
    }
    exit;
}
if($action=="get_favorites"){
    if(!isset($_SESSION['user_id'])){ echo json_encode([]); exit; }
    $userId = $_SESSION['user_id'];
    $stmt = $pdo->prepare("
        SELECT f.project_id, p.name, p.description, p.images 
        FROM favorites f 
        JOIN projects p ON f.project_id = p.id 
        WHERE f.user_id = ?
    ");
    $stmt->execute([$userId]);
    $favorites = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach($favorites as &$f){
        $f['images'] = json_decode($f['images'], true) ?? [];
    }
    echo json_encode($favorites);
    exit;
}
if ($action == "remove_fav") {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(["status" => "error", "message" => "يجب تسجيل الدخول"]);
        exit;
    }
    $userId    = $_SESSION['user_id'];
    $projectId = $_POST['project_id'] ?? 0;
    $stmt = $pdo->prepare("DELETE FROM favorites WHERE user_id = ? AND project_id = ?");
    $stmt->execute([$userId, $projectId]);
    echo json_encode(["status" => "success", "message" => "تم حذف المنتج من المفضلة"]);
    exit;
}
if($action=="get_cart"){
    if(!isset($_SESSION['user_id'])){ echo json_encode([]); exit; }
    $userId = $_SESSION['user_id'];
    $stmt = $pdo->prepare("SELECT c.project_id,c.quantity,p.name,p.images FROM cart c JOIN projects p ON c.project_id=p.id WHERE c.user_id=?");
    $stmt->execute([$userId]);
    $cart = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach($cart as &$c){ $c['images']=json_decode($c['images'],true)??[]; }
    echo json_encode($cart);
    exit;
}
if($action=="get_favorites"){
    if(!isset($_SESSION['user_id'])){ echo json_encode([]); exit; }
    $userId = $_SESSION['user_id'];
    $stmt = $pdo->prepare("SELECT f.project_id,p.name,p.images FROM favorites f JOIN projects p ON f.project_id=p.id WHERE f.user_id=?");
    $stmt->execute([$userId]);
    $favorites = $stmt->fetchAll(PDO::FETCH_ASSOC);
    foreach($favorites as &$f){ $f['images']=json_decode($f['images'],true)??[]; }
    echo json_encode($favorites);
    exit;
}
if($action == "logout"){
    session_unset();
    session_destroy();
    echo json_encode(["status" => "success", "message" => "تم تسجيل الخروج"]);
    exit;
}
echo json_encode(["status"=>"error","message"=>"عملية غير معروفة"]);
?>
