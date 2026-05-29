// ============================================================
// GLOBAL STATE
// These two arrays store all our data in memory (no database).
// ============================================================

let allProducts = []; // All products fetched from the server
let cart = [];        // Products added to the cart

// ============================================================
// GET ELEMENTS FROM HTML
// We store references here so we don't have to search the DOM
// every time we need them.
// ============================================================

// Cart UI elements
const cartBtn          = document.getElementById('cart-btn');
const cartPanel        = document.getElementById('cart-panel');
const closeCartBtn     = document.getElementById('close-cart-btn');
const cartItemsEl      = document.getElementById('cart-items');
const cartCountEl      = document.getElementById('cart-count');
const cartTotalEl      = document.getElementById('cart-total');
const overlay          = document.getElementById('overlay');

// Checkout modal — shared refs (used by openModal / closeModal)
const checkoutBtn   = document.getElementById('checkout-btn');
const checkoutModal = document.getElementById('checkout-modal');
const closeModalBtn = document.getElementById('close-modal-btn');

// Product grid + filters
const productGridEl    = document.getElementById('product-grid');
const filterBtns       = document.querySelectorAll('.filter-btn');

// Responsive Hamburger menu
const menuToggleBtn    = document.getElementById('menu-toggle-btn');
const navLinksEl       = document.querySelector('.nav-links');


// ============================================================
// INITIALIZATION
// When the page finishes loading, start by fetching the products.
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    fetchProducts();
    setupEventListeners(); // Attach all button click events
    checkOfflineStatus();  // Check if offline to activate styled map fallback
});

// ============================================================
// FETCH PRODUCTS FROM THE SERVER
// 'async/await' is used because fetching takes time.
// The keyword 'await' pauses the function until the server responds,
// so we don't try to use data that hasn't arrived yet.
// ============================================================
async function fetchProducts() {
    try {
        const response = await fetch('/api/products'); // Ask the server for data
        const data     = await response.json();        // Convert the response to a JS object

        allProducts = data;       // Save the full list
        renderProducts(allProducts); // Show all products
    } catch (error) {
        // If the fetch fails, show an error message in the grid
        console.error('Could not load products:', error);
        productGridEl.innerHTML = '<p style="color: var(--error); padding: 40px 0;">Could not load products. Is the server running?</p>';
    }
}

// ============================================================
// RENDER PRODUCTS TO THE PAGE
// This function takes an array of products and creates HTML cards
// for each one, then puts them in the product grid.
// ============================================================
function renderProducts(products) {
    productGridEl.innerHTML = ''; // Clear what's already there

    if (products.length === 0) {
        productGridEl.innerHTML = '<p style="color: var(--text-muted); padding: 40px 0;">No products found in this category.</p>';
        return;
    }

    // Loop over each product and build its card HTML
    products.forEach(function(product) {
        const card = document.createElement('div');
        card.className = 'product-card';

        // Template literal (backtick string) lets us embed variables with ${}
        card.innerHTML = `
            <img
                src="${product.image_url}"
                alt="${product.name}"
                class="product-card-img"
                loading="lazy"
                onerror="this.src='images/pproduct_charcoal.png'"
            >
            <div class="product-card-body">
                <p class="product-card-category">${product.category}</p>
                <h3 class="product-card-name">${product.name}</h3>
                <p class="product-card-desc">${product.description}</p>
                <div class="product-card-footer">
                    <span class="price-display">$${product.price.toFixed(2)}</span>
                    <button class="btn-primary" onclick="addToCart(${product.id})">Add to Cart</button>
                </div>
            </div>
        `;

        productGridEl.appendChild(card); // Add the card to the page
    });
}

// ============================================================
// CATEGORY FILTER LOGIC
// When a filter button is clicked, we filter the allProducts array
// and re-render only the matching products.
// No page reload needed — we just change the DOM.
// ============================================================
filterBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
        // Remove 'active' style from all buttons
        filterBtns.forEach(function(b) { b.classList.remove('active'); });

        // Add 'active' style to the clicked button
        btn.classList.add('active');

        const category = btn.getAttribute('data-category'); // Get the category name from the HTML

        if (category === 'All') {
            renderProducts(allProducts); // Show everything
        } else {
            // .filter() creates a new array containing only products that match
            const filtered = allProducts.filter(function(p) {
                return p.category === category;
            });
            renderProducts(filtered);
        }
    });
});

// ============================================================
// CART — ADD ITEM
// Finds the product by ID and either increases its quantity
// (if it's already in the cart) or adds it as a new item.
// ============================================================
function addToCart(productId) {
    // .find() returns the first item where the condition is true
    const product     = allProducts.find(function(p) { return p.id === productId; });
    const existingItem = cart.find(function(item) { return item.id === productId; });

    if (existingItem) {
        existingItem.quantity += 1; // Item already in cart — just increase quantity
    } else {
        // Spread operator {...product} creates a copy of the product object,
        // then we add a new 'quantity' property to it.
        cart.push({ ...product, quantity: 1 });
    }

    updateCartUI(); // Refresh the cart display
    openCart();     // Open the cart panel so user sees what they added
}

// ============================================================
// CART — CHANGE QUANTITY
// Called by the + and - buttons on each cart item.
// 'amount' is +1 or -1.
// ============================================================
function changeQuantity(productId, amount) {
    const item = cart.find(function(i) { return i.id === productId; });

    if (item) {
        item.quantity += amount;

        // If quantity reaches 0, remove the item completely
        if (item.quantity <= 0) {
            removeItem(productId);
        } else {
            updateCartUI();
        }
    }
}

// ============================================================
// CART — REMOVE ITEM
// .filter() keeps all items EXCEPT the one with this ID.
// ============================================================
function removeItem(productId) {
    cart = cart.filter(function(item) { return item.id !== productId; });
    updateCartUI();
}

// ============================================================
// CART — UPDATE THE HTML DISPLAY
// Rebuilds the cart panel content based on the current cart array.
// Also updates the item count badge and total price.
// ============================================================
function updateCartUI() {
    cartItemsEl.innerHTML = ''; // Clear current cart display

    if (cart.length === 0) {
        cartItemsEl.innerHTML = '<p class="cart-empty-msg">Your cart is empty.</p>';
        cartCountEl.textContent = '0';
        cartTotalEl.textContent = '0.00';
        return;
    }

    let totalItems = 0;
    let totalPrice = 0;

    cart.forEach(function(item) {
        totalItems += item.quantity;
        totalPrice += item.price * item.quantity;

        const el = document.createElement('div');
        el.className = 'cart-item';
        el.innerHTML = `
            <div class="cart-item-info">
                <p class="cart-item-name">${item.name}</p>
                <p class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</p>
            </div>
            <div class="cart-item-controls">
                <button onclick="changeQuantity(${item.id}, -1)" aria-label="Decrease quantity">−</button>
                <span class="qty-display">${item.quantity}</span>
                <button onclick="changeQuantity(${item.id}, 1)" aria-label="Increase quantity">+</button>
                <button class="remove-item-btn" onclick="removeItem(${item.id})" aria-label="Remove item">&times;</button>
            </div>
        `;
        cartItemsEl.appendChild(el);
    });

    // Update the badge and total price in the HTML
    cartCountEl.textContent = totalItems;
    cartTotalEl.textContent = totalPrice.toFixed(2);
}

// ============================================================
// UI — OPEN / CLOSE CART
// Adding/removing the 'open' class triggers the CSS slide animation.
// ============================================================
function openCart() {
    closeMobileMenu(); // Close mobile navbar when cart opens
    cartPanel.classList.add('open');
    overlay.classList.add('active');
}

function closeCart() {
    cartPanel.classList.remove('open');
    // Only remove the overlay if the modal is not open
    if (!checkoutModal.classList.contains('active')) {
        overlay.classList.remove('active');
    }
}

// ============================================================
// CHECKOUT MODAL — 5-Step Flow
// ============================================================

// ── DOM references ───────────────────────────────────────────
const closeModalBtn2      = document.getElementById('close-modal-btn-2');
const closeModalCancel    = document.getElementById('close-modal-btn-cancel');
const coStepper           = document.getElementById('co-stepper');
const coPanels            = document.querySelectorAll('.co-panel');
const coStepDots          = [1, 2, 3].map(n => document.getElementById(`co-step-dot-${n}`));
const coLines             = [1, 2].map(n => document.getElementById(`co-line-${n}`));
// Step 1
const coItems             = document.getElementById('co-items');
const coSubtotal          = document.getElementById('co-subtotal');
const coVat               = document.getElementById('co-vat');
const coTotal             = document.getElementById('co-total');
const coStep1Next         = document.getElementById('co-step1-next');
// Step 2
const coName              = document.getElementById('co-name');
const coEmail             = document.getElementById('co-email');
const coPhone             = document.getElementById('co-phone');
const coAddress           = document.getElementById('co-address');
const coDetailsError      = document.getElementById('co-details-error');
const coStep2Back         = document.getElementById('co-step2-back');
const coStep2Next         = document.getElementById('co-step2-next');
// Step 3
const payTabs             = document.querySelectorAll('.pay-tab');
const payPanels           = document.querySelectorAll('.pay-panel');
const coPayDisplay        = document.getElementById('co-pay-display');
const cardNumber          = document.getElementById('card-number');
const cardExpiry          = document.getElementById('card-expiry');
const cardCvv             = document.getElementById('card-cvv');
const cardHolder          = document.getElementById('card-holder');
const coPaymentError      = document.getElementById('co-payment-error');
const coStep3Back         = document.getElementById('co-step3-back');
const coStep3Pay          = document.getElementById('co-step3-pay');
// Step 5
const coOrderNum          = document.getElementById('co-order-num');
const coConfirmEmail      = document.getElementById('co-confirm-email');

let currentStep      = 1;
let selectedPayMethod = 'card';
let orderTotal       = 0;

// ── Step navigation ──────────────────────────────────────────
function goToStep(step) {
    currentStep = step;
    coPanels.forEach(p => p.classList.remove('active'));
    document.getElementById(`co-panel-${step}`).classList.add('active');

    // Stepper only visible on steps 1-3
    coStepper.style.visibility = step <= 3 ? 'visible' : 'hidden';

    coStepDots.forEach((dot, i) => {
        dot.classList.remove('active', 'done');
        if (i + 1 < step) {
            dot.classList.add('done');
            // Show checkmark tick inside completed dots
            dot.innerHTML = '<svg width="13" height="13" viewBox="0 0 13 13"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M2 6.5l3 3 6-6"/></svg>';
        } else {
            dot.innerHTML = `<span>${i + 1}</span>`;
            if (i + 1 === step) dot.classList.add('active');
        }
    });

    coLines.forEach((line, i) => line.classList.toggle('done', i + 1 < step));
}

// ── Open / close ─────────────────────────────────────────────
function openModal() {
    if (cart.length === 0) { alert('Your cart is empty!'); return; }
    closeCart();
    populateOrderSummary();
    goToStep(1);
    checkoutModal.classList.add('active');
    overlay.classList.add('active');
}

function closeModal() {
    checkoutModal.classList.remove('active');
    overlay.classList.remove('active');
    // Reset stepper state after animation
    setTimeout(() => goToStep(1), 350);
}

// ── Step 1: populate order summary ───────────────────────────
function populateOrderSummary() {
    coItems.innerHTML = '';
    let subtotal = 0;

    // Build one row per cart item
    cart.forEach(function(item) {
        const lineTotal = item.price * item.quantity;
        subtotal += lineTotal;
        const row = document.createElement('div');
        row.className = 'co-item';
        row.innerHTML = `
            <div>
                <p class="co-item-name">${item.name}</p>
                <p class="co-item-qty">&times; ${item.quantity}</p>
            </div>
            <span class="co-item-price">&euro;${lineTotal.toFixed(2)}</span>
        `;
        coItems.appendChild(row);
    });

    const vat = subtotal * 0.23;
    orderTotal = subtotal + vat;

    coSubtotal.textContent  = `\u20AC${subtotal.toFixed(2)}`;
    coVat.textContent       = `\u20AC${vat.toFixed(2)}`;
    coTotal.textContent     = `\u20AC${orderTotal.toFixed(2)}`;
    coPayDisplay.textContent = `\u20AC${orderTotal.toFixed(2)}`;
    coStep3Pay.textContent   = `Pay \u20AC${orderTotal.toFixed(2)}`;
}

// ── Step 1 → 2 ───────────────────────────────────────────────
coStep1Next.addEventListener('click', function() { goToStep(2); });

// ── Step 2 validation ────────────────────────────────────────
coStep2Back.addEventListener('click', function() { goToStep(1); });
coStep2Next.addEventListener('click', function() {
    const name    = coName.value.trim();
    const email   = coEmail.value.trim();
    const phone   = coPhone.value.trim();
    const address = coAddress.value.trim();

    if (!name || !email || !phone || !address) {
        coDetailsError.textContent = 'Please fill in all fields.';
        coDetailsError.classList.add('active');
        return;
    }
    if (name.length < 3) {
        coDetailsError.textContent = 'Name must be at least 3 characters long.';
        coDetailsError.classList.add('active');
        return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        coDetailsError.textContent = 'Please enter a valid email address.';
        coDetailsError.classList.add('active');
        return;
    }
    if (!/^\d+$/.test(phone)) {
        coDetailsError.textContent = 'Phone number must contain digits only.';
        coDetailsError.classList.add('active');
        return;
    }
    if (phone.length < 7 || phone.length > 15) {
        coDetailsError.textContent = 'Phone number must be between 7 and 15 digits.';
        coDetailsError.classList.add('active');
        return;
    }
    if (address.length < 10) {
        coDetailsError.textContent = 'Shipping address must be at least 10 characters long.';
        coDetailsError.classList.add('active');
        return;
    }
    coDetailsError.classList.remove('active');
    goToStep(3);
});

// ── Payment tabs ─────────────────────────────────────────────
payTabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
        payTabs.forEach(t => t.classList.remove('active'));
        payPanels.forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        selectedPayMethod = tab.dataset.method;
        document.getElementById(`pay-panel-${selectedPayMethod}`).classList.add('active');
    });
});

// ── Card auto-formatting ──────────────────────────────────────
cardNumber.addEventListener('input', function() {
    // Keep only digits, max 16
    let raw = this.value.replace(/\D/g, '').slice(0, 16);
    // Insert double-space every 4 digits for visual grouping
    this.value = raw.replace(/(\d{4})(?=\d)/g, '$1  ');
});

cardExpiry.addEventListener('input', function() {
    let raw = this.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) raw = raw.slice(0, 2) + ' / ' + raw.slice(2);
    this.value = raw;
});

cardCvv.addEventListener('input', function() {
    this.value = this.value.replace(/\D/g, '').slice(0, 3);
});

// ── Step 3 navigation & pay ───────────────────────────────────
coStep3Back.addEventListener('click', function() { goToStep(2); });

document.getElementById('apple-pay-trigger').addEventListener('click', processPayment);
document.getElementById('google-pay-trigger').addEventListener('click', processPayment);

coStep3Pay.addEventListener('click', function() {
    if (selectedPayMethod === 'card') {
        const num  = cardNumber.value.replace(/\s/g, '');
        const exp  = cardExpiry.value.trim();
        const cvv  = cardCvv.value.trim();
        const name = cardHolder.value.trim();
        if (num.length !== 16) {
            coPaymentError.textContent = 'Card number must be exactly 16 digits.';
            coPaymentError.classList.add('active');
            return;
        }
        if (!/^(0[1-9]|1[0-2])\s?\/\s?([2-9][0-9])$/.test(exp)) {
            coPaymentError.textContent = 'Expiry date must be in MM / YY format.';
            coPaymentError.classList.add('active');
            return;
        }
        if (cvv.length !== 3) {
            coPaymentError.textContent = 'CVV must be exactly 3 digits.';
            coPaymentError.classList.add('active');
            return;
        }
        if (name.length < 3) {
            coPaymentError.textContent = 'Cardholder name must be at least 3 characters.';
            coPaymentError.classList.add('active');
            return;
        }
    }
    coPaymentError.classList.remove('active');
    processPayment();
});

// ── Process payment & save order ─────────────────────────────
async function processPayment() {
    goToStep(4); // Show spinner

    const customer = {
        name:    coName.value.trim(),
        email:   coEmail.value.trim(),
        phone:   coPhone.value.trim(),
        address: coAddress.value.trim()
    };

    const items = cart.map(function(item) {
        return { id: item.id, name: item.name, quantity: item.quantity, price: item.price };
    });

    try {
        // Run fetch and a minimum 1.8 s delay in parallel for UX
        const [response] = await Promise.all([
            fetch('/api/orders', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({
                    customer,
                    items,
                    paymentMethod: selectedPayMethod,
                    total: orderTotal.toFixed(2)
                })
            }),
            new Promise(r => setTimeout(r, 1800))
        ]);

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Server error');

        // Show success screen
        coOrderNum.textContent     = `#${data.orderId}`;
        coConfirmEmail.textContent = customer.email;

        // Show Ethereal preview link if the server returned one
        if (data.emailPreviewUrl) {
            document.getElementById('co-email-preview-link').href = data.emailPreviewUrl;
            document.getElementById('co-email-preview-wrap').style.display = 'block';
        }

        goToStep(5);

        // Clear the cart
        cart = [];
        updateCartUI();

    } catch (err) {
        console.error('Order failed:', err.message);
        goToStep(3);
        coPaymentError.textContent = `Payment failed: ${err.message}`;
        coPaymentError.classList.add('active');
    }
}

// ── Event listeners setup ────────────────────────────────────
function setupEventListeners() {
    cartBtn.addEventListener('click', openCart);
    closeCartBtn.addEventListener('click', closeCart);
    checkoutBtn.addEventListener('click', openModal);
    closeModalBtn.addEventListener('click', closeModal);
    closeModalBtn2.addEventListener('click', closeModal);
    closeModalCancel.addEventListener('click', closeModal);

    // Wire mobile menu toggle event
    menuToggleBtn.addEventListener('click', toggleMobileMenu);

    // Auto-close menu drawer when selecting menu items
    const navLinks = navLinksEl.querySelectorAll('a');
    navLinks.forEach(function(link) {
        link.addEventListener('click', closeMobileMenu);
    });

    // One overlay click handler closes everything
    overlay.addEventListener('click', function() {
        closeCart();
        closeModal();
        closeContactModal();
        closeMobileMenu();
    });
}

// ============================================================
// CONTACT MODAL
// Opens when the user clicks "Contact Us" in the footer.
// ============================================================

const contactModal      = document.getElementById('contact-modal');
const closeContactBtn   = document.getElementById('close-contact-modal-btn');
const closeContactBtn2  = document.getElementById('close-contact-modal-btn-2');
const contactForm       = document.getElementById('contact-form');
const contactError      = document.getElementById('contact-error');

// Open the contact modal and show the overlay
function openContactModal() {
    contactModal.classList.add('active');
    overlay.classList.add('active');
}

// Close the contact modal and hide the overlay
function closeContactModal() {
    contactModal.classList.remove('active');
    overlay.classList.remove('active');
    contactError.classList.remove('active');
}

// Wire up the two close buttons inside the modal
closeContactBtn.addEventListener('click', closeContactModal);
closeContactBtn2.addEventListener('click', closeContactModal);
// Note: overlay click is handled centrally in setupEventListeners()

// ============================================================
// FORM VALIDATION — CONTACT
// Checks that every field is filled and respects length constraints before submission.
// ============================================================
contactForm.addEventListener('submit', function(event) {
    event.preventDefault();

    const name    = document.getElementById('contact-name').value.trim();
    const email   = document.getElementById('contact-email').value.trim();
    const subject = document.getElementById('contact-subject').value.trim();
    const message = document.getElementById('contact-message').value.trim();

    // Field presence checks
    if (!name || !email || !subject || !message) {
        contactError.textContent = 'Please fill in all fields before sending.';
        contactError.classList.add('active');
        return;
    }

    // Length validation for name input
    if (name.length < 3) {
        contactError.textContent = 'Name must be at least 3 characters long.';
        contactError.classList.add('active');
        return;
    }

    // Basic email format check using a regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        contactError.textContent = 'Please enter a valid email address.';
        contactError.classList.add('active');
        return;
    }

    // Subject length check
    if (subject.length < 5) {
        contactError.textContent = 'Subject must be at least 5 characters long.';
        contactError.classList.add('active');
        return;
    }

    // Message block length check
    if (message.length < 15) {
        contactError.textContent = 'Message must be at least 15 characters long.';
        contactError.classList.add('active');
        return;
    }

    // All good — reset error, show confirmation, close modal
    contactError.classList.remove('active');
    contactError.textContent = 'Please fill in all fields before sending.';
    alert(`Thank you, ${name}! Your message has been sent. We'll be in touch soon.`);
    contactForm.reset();
    closeContactModal();
});


// ============================================================
// NEWSLETTER
// Handles the footer newsletter form, opens modal, and submits
// ============================================================

const footerNewsletterForm = document.querySelector('.footer-newsletter-form');
const footerEmailInput     = document.getElementById('footer-email');

const newsletterModal      = document.getElementById('newsletter-modal');
const closeNewsletterBtn   = document.getElementById('close-newsletter-modal-btn');
const closeNewsletterBtn2  = document.getElementById('close-newsletter-modal-btn-2');
const newsletterConfirmForm = document.getElementById('newsletter-confirm-form');
const newsletterConsent    = document.getElementById('newsletter-consent');
const newsletterError      = document.getElementById('newsletter-error');

function openNewsletterModal() {
    newsletterModal.classList.add('active');
    overlay.classList.add('active');
}

function closeNewsletterModal() {
    newsletterModal.classList.remove('active');
    overlay.classList.remove('active');
    newsletterError.classList.remove('active');
    newsletterConsent.checked = false;
}

closeNewsletterBtn.addEventListener('click', closeNewsletterModal);
closeNewsletterBtn2.addEventListener('click', closeNewsletterModal);

// Hook into overlay click
overlay.addEventListener('click', function() {
    if (newsletterModal.classList.contains('active')) {
        closeNewsletterModal();
    }
});

// Step 1: User enters email in footer and clicks submit
footerNewsletterForm.addEventListener('submit', function(event) {
    event.preventDefault();
    const email = footerEmailInput.value.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('Please enter a valid email address.');
        return;
    }

    openNewsletterModal();
});

// Step 2: User confirms consent in modal
newsletterConfirmForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    if (!newsletterConsent.checked) {
        newsletterError.classList.add('active');
        return;
    }
    newsletterError.classList.remove('active');

    const email = footerEmailInput.value.trim();

    try {
        const response = await fetch('/api/newsletter', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        });

        // Check if response is JSON
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
            throw new Error("Server did not return JSON. Please ensure the server has been restarted.");
        }

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Server error');

        alert('Subscription successful! Thank you for subscribing to our newsletter.');
        
        // Clean up
        footerNewsletterForm.reset();
        closeNewsletterModal();
    } catch (err) {
        console.error('Newsletter error:', err.message);
        alert(`Failed to subscribe: ${err.message}`);
    }
});
// ============================================================
// MOBILE MENU TOGGLE HANDLERS
// Manages display classes and accessibility properties for the responsive menu.
// ============================================================
function toggleMobileMenu() {
    const isExpanded = navLinksEl.classList.toggle('open');
    menuToggleBtn.classList.toggle('open');
    menuToggleBtn.setAttribute('aria-expanded', isExpanded);
    if (isExpanded) {
        closeCart();
    }
}

function closeMobileMenu() {
    navLinksEl.classList.remove('open');
    menuToggleBtn.classList.remove('open');
    menuToggleBtn.setAttribute('aria-expanded', 'false');
}

// ============================================================
// OFFLINE CONNECTION CHECKER
// Detects if the platform is loaded locally without internet.
// If offline, replaces Google Maps iframe with a premium local mockup.
// ============================================================
function checkOfflineStatus() {
    if (!navigator.onLine) {
        console.warn("⚠️ Offline mode detected. Activating offline fallback assets...");
        
        // Replaces Google Maps iframe with a styled offline schematic mapping
        const mapFrame = document.querySelector('.map-frame');
        if (mapFrame) {
            mapFrame.innerHTML = `
                <div class="offline-map-placeholder">
                    <div class="offline-map-grid"></div>
                    <div class="offline-map-pin">📍</div>
                    <div class="offline-map-text">
                        <strong>OFFLINE MAP PREVIEW</strong><br>
                        14 Grafton Street, Dublin 2, Ireland<br>
                        <small>Drop-off Repair Depot Location</small>
                    </div>
                </div>
            `;
        }
    }
}

