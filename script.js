let currentUser = null;
let projects = [];
let cart = [];
let favorites = [];
let myProjects = [];
let selectedImages = [];
// فتح وإغلاق المودالات
function openModal(id){document.getElementById(id).classList.add('active');}
function closeModal(id){document.getElementById(id).classList.remove('active');}
// إشعار قصير
function showToast(msg){
    let t=document.createElement('div'); 
    t.className='toast'; 
    t.textContent=msg;
    document.body.appendChild(t); 
    setTimeout(()=>t.remove(),3000);
}
// تسجيل الدخول
function login(){
    let email = document.getElementById('loginEmail').value.trim();
    let pass  = document.getElementById('loginPass').value;

    fetch('db.php',{
        method:'POST',
        body:new URLSearchParams({
            action:'login',
            email: email,
            password: pass
        })
    })
    .then(res=>res.json())
    .then(data=>{
        if(data.status=='success'){
            currentUser=data.user;
            afterLogin();
            showToast('مرحباً ' + currentUser.name);
            closeModal('loginModal');
            showSection('projects');
        } 
        else alert(data.message);
    });
}
// التسجيل
function register(){
    let name=document.getElementById('regName').value.trim();
    let email=document.getElementById('regEmail').value.trim();
    let pass=document.getElementById('regPass').value;
    let address=document.getElementById('regAddress').value.trim();
    let type=document.getElementById('regType').value;

    fetch('db.php',{
        method:'POST',
        body:new URLSearchParams({
            action:'register',
            name: name,
            email: email,
            password: pass,
            address: address,
            type: type
        })
    })
    .then(res=>res.json())
    .then(data=>{
        if(data.status=='success'){
            loginAfterRegister(email,pass);
            closeModal('registerModal');
        }
        else alert(data.message);
    });
}
function loginAfterRegister(email,pass){
    fetch('db.php',{
        method:'POST',
        body:new URLSearchParams({
            action:'login',
            email: email,
            password: pass
        })
    })
    .then(res=>res.json())
    .then(data=>{
        if(data.status=='success'){ 
            currentUser=data.user; 
            afterLogin(); 
            showToast('تم إنشاء الحساب'); 
            showSection('projects');
        }
    });
}
// بعد تسجيل الدخول
function afterLogin(){
    document.getElementById('loginBtn').style.display='none';
    document.getElementById('logoutBtn').style.display='none';
    document.getElementById('dash').style.display='none';
    document.getElementById('profileBtn').style.display='none';
    document.getElementById('menuToggle').style.display='block';
    document.querySelector('.cart-icon').style.display = 'flex';
    if (currentUser) {
        document.getElementById('pName').textContent    = currentUser.name  || '';
        document.getElementById('pEmail').textContent   = currentUser.email || '';
        document.getElementById('pAddress').textContent = currentUser.address || '';
        document.getElementById('pType').textContent    = 
            currentUser.type === 'seller' ? 'بائع' : 'مشتري';
        document.getElementById('editName').value    = currentUser.name  || '';
        document.getElementById('editEmail').value   = currentUser.email || '';
        document.getElementById('editAddress').value = currentUser.address || '';
        document.getElementById('editType').value    = currentUser.type  || 'buyer';
    }
    renderDashboard();  
    if (currentUser && currentUser.type === 'seller') {
        fetchMyProjects();  
    }
    fetchProjects(); 
    fetchCart(); 
    fetchFavorites();
}
function saveContact(){
    if (!currentUser) {
        showToast('يجب تسجيل الدخول أولاً');
        return;
    }

    const whatsapp = document.getElementById('whatsapp').value.trim();
    const facebook = document.getElementById('facebook').value.trim();
    const phone    = document.getElementById('phone').value.trim();
    const location = document.getElementById('location').value.trim();

    fetch('db.php', {
        method: 'POST',
        body: new URLSearchParams({
            action: 'save_contact',
            whatsapp: whatsapp,
            facebook: facebook,
            phone: phone,
            location: location
        })
    })
    .then(res => res.json())
    .then(data => {
     if (data.status === 'success') {
    currentUser.whatsapp = whatsapp;
    currentUser.facebook = facebook;
    currentUser.phone    = phone;
    currentUser.location = location;
    renderContactDisplay(); 
    showToast('تم حفظ طرق التواصل');
    closeModal('contactModal');
}
 else {
            alert(data.message || 'حدث خطأ أثناء حفظ طرق التواصل');
        }
    })
    .catch(err => {
        console.error(err);
        alert('خطأ في الاتصال بالخادم');
    });
}
function saveProfile(){
  if (!currentUser) {
    showToast('يجب تسجيل الدخول أولاً');
    return;
  }
  const name    = document.getElementById('editName').value.trim();
  const email   = document.getElementById('editEmail').value.trim();
  const address = document.getElementById('editAddress').value.trim();
  const type    = document.getElementById('editType').value;
  if (!name) {
    showToast('الاسم مطلوب');
    return;
  }
  if (!email) {
    showToast('البريد مطلوب');
    return;
  }
  fetch('db.php', {
    method: 'POST',
    body: new URLSearchParams({
      action: 'update_profile',
      name: name,
      email: email,
      address: address,
      type: type
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.status === 'success') {
      currentUser = data.user || currentUser;
      document.getElementById('pName').textContent = currentUser.name || '';
      document.getElementById('pEmail').textContent = currentUser.email || '';
      document.getElementById('pAddress').textContent = currentUser.address || '';
      document.getElementById('pType').textContent =
        currentUser.type === 'seller' ? 'بائع' : 'مشتري';
      showToast('تم حفظ معلوماتك بنجاح');
    } else {
      alert(data.message || 'حدث خطأ أثناء حفظ المعلومات');
    }
  })
  .catch(err => {
    console.error(err);
    alert('خطأ في الاتصال بالخادم');
  });
}
function renderContactDisplay(){
    const box = document.getElementById('contactDisplay');
    if (!box || !currentUser) return;

    box.innerHTML = `
        <div class="contact-row">
            <i class="fab fa-whatsapp"></i>
            <span>${currentUser.whatsapp || 'غير مضاف'}</span>
        </div>

        <div class="contact-row">
            <i class="fab fa-facebook"></i>
            <span>${currentUser.facebook || 'غير مضاف'}</span>
        </div>

        <div class="contact-row">
            <i class="fas fa-phone"></i>
            <span>${currentUser.phone || 'غير مضاف'}</span>
        </div>

        <div class="contact-row">
            <i class="fas fa-map-marker-alt"></i>
            <span>${currentUser.location || 'غير مضاف'}</span>
        </div>
    `;
}
// تسجيل الخروج
function logout(){
    fetch('db.php',{
        method:'POST',
        body:new URLSearchParams({action:'logout'})
    })
    .finally(()=>{
        currentUser=null;
        document.getElementById('loginBtn').style.display='block';
        document.getElementById('logoutBtn').style.display='none';
        document.getElementById('dash').style.display='none';
        document.getElementById('profileBtn').style.display='none';
        document.querySelector('.cart-icon').style.display = 'none';
        showSection('home');
    });
}
// مشاريع
function fetchProjects(){
    fetch('db.php?action=get_projects')
    .then(res => res.json())
    .then(data => {
        projects = data;
        renderProjects();
    });
}
function renderProjects(){
    const container = document.getElementById('projectsGrid');

    container.innerHTML = projects.map(p => {

        let imgs = [];
        if (Array.isArray(p.images)) {
            imgs = p.images;
        } else if (typeof p.images === 'string' && p.images.trim() !== '') {
            try {
                imgs = JSON.parse(p.images);
            } catch (e) {
                imgs = [];
            }
        }
        const img = (imgs && imgs.length) ? imgs[0] : "no-image.png";
  let actionsHtml = "";
if (currentUser) {
  actionsHtml = `
    <button class="add-cart-btn"
      onclick="event.stopPropagation();addToCart(${p.id})">
      <i class="fas fa-cart-plus"></i>
      إضافة للسلة
    </button>
  `;
}

        const priceText = (p.price !== undefined && p.price !== null)
            ? `<p class="price">السعر: ${p.price} شيكل</p>`
            : '';
        return `
        <div class="project-card">
        <button class="fav-btn top-heart"
    onclick="event.stopPropagation();toggleFavorite(${p.id})">
    <i class="fas fa-heart"></i>
  </button>
            <img src="${img}" alt="${p.name}" onclick="openProductDetails(${p.id})" class="clickable">
            <div class="project-info">
                <h3>${p.name}</h3>
                ${priceText}
                <p>${p.description || ''}</p>
                <div class="proj-actions">
                    ${actionsHtml}
                </div>
            </div>
        </div>`;
    }).join('');
}
function searchProjects(){
  const q = document.getElementById('searchInput').value
            .toLowerCase()
            .trim();
  if(q === ''){
    renderProjects(); 
    return;
  }
  const filtered = projects.filter(p =>
    (p.name && p.name.toLowerCase().includes(q)) ||
    (p.description && p.description.toLowerCase().includes(q))
  );
  renderProjectsFiltered(filtered);
}
function renderProjectsFiltered(list){
  const container = document.getElementById('projectsGrid');

  if(!list || list.length === 0){
    container.innerHTML = '<p style="text-align:center">لا يوجد نتائج</p>';
    return;
  }

  container.innerHTML = list.map(p => {

    let imgs = [];
    if (Array.isArray(p.images)) {
      imgs = p.images;
    } else if (typeof p.images === 'string' && p.images.trim() !== '') {
      try { imgs = JSON.parse(p.images); } catch (e) {}
    }

    const img = imgs.length ? imgs[0] : 'no-image.png';

    return `
      <div class="project-card">
        <button class="fav-btn top-heart"
          onclick="event.stopPropagation();toggleFavorite(${p.id})">
          <i class="fas fa-heart"></i>
        </button>

        <img src="${img}" alt="${p.name}"
             onclick="openProductDetails(${p.id})" class="clickable">

        <div class="project-info">
          <h3>${p.name}</h3>
          ${p.price ? `<p class="price">السعر: ${p.price} شيكل</p>` : ''}
          <p>${p.description || ''}</p>
        </div>
      </div>
    `;
  }).join('');
}
function renderDashboard(){
    const dashCards   = document.getElementById('dashCards');
    const welcomeName = document.getElementById('welcomeName');

    if (!dashCards) return;

    if (welcomeName && currentUser) {
        welcomeName.textContent = currentUser.name || '';
    }

    if (!currentUser) {
        dashCards.innerHTML = '';
        return;
    }

    // لوحتي حسب نوع الحساب
    if (currentUser.type === 'seller') {
        dashCards.innerHTML = `
            <div class="dash-card" onclick="openAddProjectModal()">
                <h3>إضافة مشروع جديد</h3>
                <p>أضف منتجك مع الصور والوصف</p>
            </div>
            <div class="dash-card" onclick="openMyProjects()">
                <h3>مشاريعي السابقة</h3>
                <p>عرض وإدارة المشاريع التي أضفتها</p>
            </div>
        `;
    } else {
        dashCards.innerHTML = `
            <div class="dash-card" onclick="goToFavorites()">
                <h3>مشاريعي المفضلة</h3>
                <p>عرض المشاريع التي قمت بحفظها</p>
            </div>
            <div class="dash-card" onclick="goToCart()">
                <h3>سلة التسوق</h3>
                <p>عرض المنتجات التي تنوي شراءها</p>
            </div>
        `;
    }
}
function openAddProjectModal(){
    if (!currentUser || currentUser.type !== 'seller') {
        showToast('هذه الميزة لأصحاب المشاريع فقط');
        return;
    }
    document.getElementById('projName').value = '';
    document.getElementById('projDesc').value = '';
    document.getElementById('projectPrice').value = '';
    document.getElementById('projImages').value = '';
    document.getElementById('imagesContainer').innerHTML = '';
    selectedImages = [];

    openModal('projectModal');
}
function saveProject(){
    if (!currentUser || currentUser.type !== 'seller') {
        showToast('هذه الميزة لأصحاب المشاريع فقط');
        return;
    }
    const name  = document.getElementById('projName').value.trim();
    const desc  = document.getElementById('projDesc').value.trim();
    const price = document.getElementById('projectPrice').value;
    if (!name) {
        showToast('يجب إدخال اسم المشروع');
        return;
    }
    if (!price || price <= 0) {
        showToast('يجب إدخال سعر صحيح');
        return;
    }
    if (!selectedImages.length) {
        showToast('يجب اختيار صورة واحدة على الأقل');
        return;
    }
    const fd = new FormData();
    fd.append('action', 'add_project');
    fd.append('name', name);
    fd.append('description', desc);
    fd.append('price', price);
    for (let i = 0; i < selectedImages.length; i++) {
        fd.append('images[]', selectedImages[i]);
    }
    fetch('db.php', {
        method: 'POST',
        body: fd
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            showToast('تم حفظ المشروع بنجاح');
            closeModal('projectModal');
            selectedImages = [];
            fetchProjects();
            fetchMyProjects();
        } else {
            alert(data.message || 'حدث خطأ أثناء حفظ المشروع');
        }
    })
    .catch(err => {
        console.error(err);
        alert('خطأ في الاتصال بالخادم');
    });
}
function addImages(files){
    const container = document.getElementById('imagesContainer');
    Array.from(files).forEach(file => {
        selectedImages.push(file);
    });
    container.innerHTML = '';
    selectedImages.forEach((file, index) => {
        const div = document.createElement('div');
        div.className = 'image-preview';
        div.textContent = (index + 1) + ' - ' + file.name;
        container.appendChild(div);
    });
}
function fetchMyProjects(){
    if (!currentUser || currentUser.type !== 'seller') return;

    fetch('db.php?action=get_my_projects')
    .then(res => res.json())
    .then(data => {
        myProjects = data;
        renderMyProjects();
    });
}
function renderMyProjects(){
    const container = document.getElementById('myProjectsGrid');
    container.innerHTML = '';

    if (!myProjects || myProjects.length === 0) {
        container.innerHTML = '<p style="text-align:center">لا يوجد مشاريع مضافة حتى الآن</p>';
        return;
    }

    myProjects.forEach(p => {
        let img = 'no-image.png';
        if (Array.isArray(p.images) && p.images.length > 0) {
            img = p.images[0];
        }

        container.innerHTML += `
        <div class="project-card">
            <div class="myproject-actions">
                <button class="delete-btn" onclick="askDeleteProject(${p.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
            <img src="${img}" alt="${p.name}">
            <div class="project-info">
                <h3>${p.name}</h3>
                <p>${p.description || ''}</p>
            </div>
        </div>`;
    });
}
function openMyProjects(){
    fetchMyProjects();
    showSection('myProjectsPage');
}
// السلة
function renderCart(){
  const container = document.getElementById('cartItems');
  container.innerHTML = '';
  if(!cart || cart.length === 0){
    container.innerHTML = '<p>السلة فارغة</p>';
    return;
  }
  cart.forEach(item => {
    const pid = item.project_id;   
  container.innerHTML += `
  <div class="product-item"
       onclick="openProductDetails(${pid})">

    <img src="${(item.images?.[0]) || 'no-image.png'}">

    <div class="cart-info">
        <h4>${item.name || ''}</h4>

        <p class="cart-qty">
            الكمية: <span>${item.quantity}</span>
        </p>

        <button class="remove-cart-btn"
                onclick="event.stopPropagation();removeFromCart(${pid})">
            <i class="fas fa-trash"></i>
            حذف
        </button>
    </div>
  </div>
`;

  });
}
function fetchCart(){
    if(!currentUser) return;
  fetch('db.php?action=get_cart')
    .then(res=>res.json())
    .then(data=>{
        cart=data; 
        updateCartCount(); 
        renderCart(); 
    });
}
function addToCart(pid){
    if(!currentUser) return openModal('authChoiceModal');

    fetch('db.php',{
        method:'POST',
        body:new URLSearchParams({
            action:'add_cart',
            user_id: currentUser.id,
            project_id: pid,
            quantity: 1
        })
    })
    .then(res=>res.json())
    .then(data=>{
        if(data.status=='success'){ 
            fetchCart(); 
            showToast('تمت الإضافة للكارت'); 
        }
    });
}
function removeFromCart(pid){
    if (!currentUser) return openModal('authChoiceModal');

    fetch('db.php', {
        method: 'POST',
        body: new URLSearchParams({
            action: 'remove_cart',
            project_id: pid
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            showToast('تم حذف المنتج من السلة');
            fetchCart(); // نرجّع تحميل السلة بعد الحذف
        } else {
            alert(data.message || 'حدث خطأ أثناء الحذف من السلة');
        }
    });
}
function updateCartCount(){
    document.getElementById('cartCountIcon').textContent=
        cart.reduce((sum,i)=>sum+i.quantity,0)||0;
}
// المفضلة
function fetchFavorites(){
    if(!currentUser) return;

    fetch('db.php?action=get_favorites')
    .then(res => res.json())
    .then(data => {
        favorites = data; 
        renderFavorites(); 
    });
}
function renderFavorites(){
  const box = document.getElementById('favoritesGrid');
  box.innerHTML = '';

  if(!favorites || favorites.length === 0){
    box.innerHTML = '<p style="text-align:center">لا يوجد مشاريع مفضلة</p>';
    return;
  }

  favorites.forEach(p => {
    const pid = p.project_id; // هذا اللي راجع من db.php في get_favorites
    const img = (Array.isArray(p.images) && p.images.length > 0) ? p.images[0] : 'no-image.png';

    box.innerHTML += `
      <div class="project-card" style="cursor:pointer"
           onclick="openProductDetails(${pid})">

        <img src="${img}" alt="${p.name || ''}">

        <div class="project-info">
          <h3>${p.name || ''}</h3>

          <button class="add-to-cart-btn"
                  onclick="event.stopPropagation(); toggleFavorite(${pid});">
            حذف من المفضلة
          </button>
        </div>
      </div>
    `;
  });
}

function openProductDetails(pid){
    window.currentProductId = pid;

    fetch('db.php?action=get_project&project_id=' + pid)
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            const project = data.project;

            // 1) الصور
            const imgs = Array.isArray(project.images) ? project.images : [];
            const mainImg = document.getElementById('pdMainImage');
            mainImg.src = imgs.length ? imgs[0] : 'no-image.png';

            const cont = document.getElementById('pdImagesContainer');
            cont.innerHTML = "";
            imgs.forEach(img => {
                cont.innerHTML += `
                    <img src="${img}" class="pd-thumb"
                         onclick="document.getElementById('pdMainImage').src='${img}'">
                `;
            });

            // 2) اسم المنتج + الوصف
            document.getElementById('pdTitle').textContent = project.name || '';
            document.getElementById('pdDescription').textContent = project.description || '';
            const priceEl = document.getElementById('pdPrice');
            if (priceEl) {
          priceEl.textContent =
           project.price !== undefined && project.price !== null
          ? `السعر: ${Number(project.price).toLocaleString()} شيكل`
    : '';

}

            // 3) طرق التواصل
            document.getElementById('pdContact').innerHTML = `
                <p>الاسم: ${project.seller_name || ''}</p>
                <p>البريد: ${project.seller_email || ''}</p>
                <p>الهاتف: ${project.seller_phone || ''}</p>
                <p>واتساب: ${project.seller_whatsapp || ''}</p>
                <p>فيسبوك: ${project.seller_facebook || ''}</p>
                <p>العنوان: ${(project.seller_location || project.seller_address) || ''}</p>
            `;

            // 4) افتح صفحة تفاصيل المنتج
            showSection('productDetailsPage');
        } else {
            alert(data.message || 'تعذر تحميل تفاصيل المنتج');
        }
    })
    .catch(err => {
        console.error(err);
        alert('خطأ في الاتصال بالخادم');
    });
}
function toggleFavorite(pid){
    if (!currentUser) return openModal('authChoiceModal');

    fetch('db.php', {
        method: 'POST',
        body: new URLSearchParams({
            action: 'add_fav',
            project_id: pid
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success'){ 
            fetchFavorites(); 
            fetchProjects(); 
            if (data.mode === 'added') {
                showToast('تمت الإضافة للمفضلة');
            } else if (data.mode === 'removed') {
                showToast('تمت الإزالة من المفضلة');
            }
        } else {
            alert(data.message || 'حدث خطأ في المفضلة');
        }
    });
}
document.addEventListener('DOMContentLoaded', () => {
    fetch('db.php?action=get_profile')
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            currentUser = data.user; 
            afterLogin();
        } else {
            fetchProjects(); // زائر → فقط المشاريع
        }
    });
});
function showSection(id){
    document.querySelectorAll(
        '#home, #projects, #dashboard, #favoritesPage, #cartPage, #myProjectsPage, #productDetailsPage, #profilePage'
    ).forEach(sec => {
        if (sec) sec.style.display = 'none';
    });

    const target = document.getElementById(id);
    if (target) target.style.display = 'block';
}
function goToFavorites(){
    if (!currentUser) {
        openModal('authChoiceModal');
        return;
    }
    showSection('favoritesPage');
}
function goToCart(){
    if (!currentUser) {
        openModal('authChoiceModal');
        return;
    }
    showSection('cartPage');
}

function askDeleteProject(id){
    projectToDelete = id;
    openModal('confirmDeleteModal');
}
function confirmDelete(){
    if (!projectToDelete) {
        closeModal('confirmDeleteModal');
        return;
    }

    fetch('db.php', {
        method: 'POST',
        body: new URLSearchParams({
            action: 'delete_project',
            project_id: projectToDelete
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            showToast('تم حذف المشروع');
            closeModal('confirmDeleteModal');
            projectToDelete = null;
            fetchProjects();    // تحديث قائمة كل المشاريع
            fetchMyProjects();  // تحديث "مشاريعي"
        } else {
            alert(data.message || 'حدث خطأ أثناء حذف المشروع');
        }
    })
    .catch(err => {
        console.error(err);
        alert('خطأ في الاتصال بالخادم');
    });
}
function addProductToCart(){
    const qty = document.getElementById('pdQty').value;

    fetch('db.php',{
        method:'POST',
        body:new URLSearchParams({
            action:'add_cart',
            project_id: window.currentProductId,
            quantity: qty
        })
    })
    .then(res => res.json())
    .then(data => {
        if(data.status === 'success'){
            showToast("تمت الإضافة للسلة");
            fetchCart();
        }
    });
}
function toggleMenu(){
  document.getElementById('userMenu').classList.add('active');
  document.getElementById('menuOverlay').classList.add('active');
}
function closeUserMenu(){
  document.getElementById('userMenu').classList.remove('active');
  document.getElementById('menuOverlay').classList.remove('active');
}
document.addEventListener('click', function(e){
  const menu = document.getElementById('userMenu');
  const toggle = document.getElementById('menuToggle');
  if (!menu || !toggle) return;
  if (toggle.contains(e.target) || menu.contains(e.target)) return;
  closeUserMenu();
});