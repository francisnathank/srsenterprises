// Navigation Active Link
document.addEventListener('DOMContentLoaded', function() {
    // Set active nav link
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('nav a');
    
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Nav cursor-follow and click ripple interaction
    navLinks.forEach(link => {
        link.addEventListener('mousemove', function(e) {
            const rect = this.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            this.style.setProperty('--mx', `${x}px`);
            this.style.setProperty('--my', `${y}px`);
        });

        link.addEventListener('click', function(e) {
            navLinks.forEach(item => item.classList.remove('active'));
            this.classList.add('active');

            const rect = this.getBoundingClientRect();
            const ripple = document.createElement('span');
            const size = Math.max(rect.width, rect.height) * 1.8;
            ripple.className = 'nav-ripple';
            ripple.style.width = `${size}px`;
            ripple.style.height = `${size}px`;
            ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
            ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
            this.appendChild(ripple);
            ripple.addEventListener('animationend', () => ripple.remove());
        });
    });

    // Product Filter
    const filterBtns = document.querySelectorAll('.filter-btn');
    const productCards = document.querySelectorAll('.product-card[data-category]');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const category = this.getAttribute('onclick').match(/'([^']+)'/)[1];
            
            // Update active state
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Filter products
            if (category === 'all') {
                productCards.forEach(card => card.style.display = 'block');
            } else {
                productCards.forEach(card => {
                    if (card.getAttribute('data-category') === category) {
                        card.style.display = 'block';
                    } else {
                        card.style.display = 'none';
                    }
                });
            }
        });
    });

    // Contact Form Submission
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Get form data
            const formData = new FormData(this);
            const data = {
                name: formData.get('name'),
                email: formData.get('email'),
                phone: formData.get('phone'),
                company: formData.get('company'),
                subject: formData.get('subject'),
                inquiry: formData.get('inquiry'),
                message: formData.get('message')
            };
            
            // Simulate form submission
            console.log('Form submitted:', data);
            
            // Show success message
            alert('Thank you for your message! We will get back to you soon.');
            this.reset();
            
            // In a real application, you would send this data to a server
            // Example:
            // fetch('/api/contact', {
            //     method: 'POST',
            //     headers: {
            //         'Content-Type': 'application/json',
            //     },
            //     body: JSON.stringify(data)
            // })
            // .then(response => response.json())
            // .then(data => console.log('Success:', data))
            // .catch((error) => console.error('Error:', error));
        });
    }

    // Smooth scrolling for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href !== '#') {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            }
        });
    });

    // Mobile menu toggle
    const mobileMenu = document.querySelector('.mobile-menu');
    const navUl = document.querySelector('nav ul');
    
    if (mobileMenu) {
        mobileMenu.addEventListener('click', function() {
            if (navUl.style.display === 'flex') {
                navUl.style.display = 'none';
            } else {
                navUl.style.display = 'flex';
                navUl.style.position = 'absolute';
                navUl.style.top = '60px';
                navUl.style.left = '0';
                navUl.style.right = '0';
                navUl.style.flexDirection = 'column';
                navUl.style.background = 'var(--primary-color)';
                navUl.style.padding = '1rem';
                navUl.style.zIndex = '99';
            }
        });
    }

    // Add fade-in animation to products on scroll
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    });

    document.querySelectorAll('.product-card').forEach(card => {
        observer.observe(card);
    });

    // Scroll to top button
    const scrollToTopBtn = createScrollToTopBtn();
    
    window.addEventListener('scroll', function() {
        if (window.pageYOffset > 300) {
            scrollToTopBtn.style.display = 'block';
        } else {
            scrollToTopBtn.style.display = 'none';
        }
    });

    scrollToTopBtn.addEventListener('click', function() {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });

    // Spare Parts Filter Functionality
    const spareFilterBtns = document.querySelectorAll('.filter-btn-spare');
    const spareCategoryBlocks = document.querySelectorAll('.spare-category-block');

    const applySpareFilter = (category, shouldScroll = true) => {
        if (!category) {
            return;
        }

        spareFilterBtns.forEach(b => {
            const isActive = b.getAttribute('data-filter-category') === category;
            b.classList.toggle('active', isActive);
        });

        spareCategoryBlocks.forEach(block => {
            const blockCategory = block.getAttribute('id').replace('spares-', '');
            if (blockCategory === category) {
                block.classList.remove('hidden');
                block.classList.add('visible');
            } else {
                block.classList.add('hidden');
                block.classList.remove('visible');
            }
        });

        if (shouldScroll) {
            const targetBlock = document.getElementById(`spares-${category}`);
            if (targetBlock) {
                setTimeout(() => {
                    targetBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            }
        }
    };
    
    spareFilterBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const category = this.getAttribute('data-filter-category');
            applySpareFilter(category, true);
        });
    });

    // Apply filter from URL when coming from home page cards.
    // Falls back to first category when no query parameter is provided.
    if (spareFilterBtns.length > 0) {
        const params = new URLSearchParams(window.location.search);
        const requestedCategory = params.get('category');
        const hasRequestedCategory = Array.from(spareFilterBtns).some(btn => btn.getAttribute('data-filter-category') === requestedCategory);
        const initialCategory = hasRequestedCategory
            ? requestedCategory
            : spareFilterBtns[0].getAttribute('data-filter-category');

        applySpareFilter(initialCategory, false);
    }

    // Build spare request links with the selected product name.
    const spareRequestLinks = document.querySelectorAll('.spare-product-card .btn-primary');
    spareRequestLinks.forEach(link => {
        const productCard = link.closest('.spare-product-card');
        const productHeading = productCard ? productCard.querySelector('h3') : null;
        const productName = productHeading ? productHeading.textContent.trim() : '';

        link.textContent = 'Request Spares or Service';

        if (productName) {
            const requestParams = new URLSearchParams({
                inquiry: 'spare-parts',
                request: productName
            });
            link.setAttribute('href', 'contact.html?' + requestParams.toString());
        }
    });
});

// Create scroll to top button
function createScrollToTopBtn() {
    const btn = document.createElement('button');
    btn.innerHTML = '↑ Top';
    btn.style.display = 'none';
    btn.style.position = 'fixed';
    btn.style.bottom = '30px';
    btn.style.right = '30px';
    btn.style.padding = '10px 15px';
    btn.style.background = 'var(--primary-color)';
    btn.style.color = 'white';
    btn.style.border = 'none';
    btn.style.borderRadius = '50px';
    btn.style.cursor = 'pointer';
    btn.style.zIndex = '999';
    btn.style.fontSize = '14px';
    btn.style.fontWeight = 'bold';
    btn.style.transition = 'all 0.3s ease';
    
    btn.addEventListener('mouseover', function() {
        this.style.background = 'var(--secondary-color)';
        this.style.transform = 'translateY(-5px)';
    });
    
    btn.addEventListener('mouseout', function() {
        this.style.background = 'var(--primary-color)';
        this.style.transform = 'translateY(0)';
    });
    
    document.body.appendChild(btn);
    return btn;
}

// Product filter function
function filterProducts(category) {
    const allProductGrids = document.querySelectorAll('.products-grid');
    
    if (category === 'all') {
        allProductGrids.forEach(grid => {
            grid.style.display = 'grid';
        });
    } else {
        allProductGrids.forEach(grid => {
            grid.style.display = 'none';
        });
        
        // Show specific category
        const specificGrid = document.getElementById(category);
        if (specificGrid) {
            specificGrid.style.display = 'grid';
        }
    }
    
    // Update button styles
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    event.target.classList.add('active');
}

// Add "Add to Inquiry" button functionality
document.addEventListener('DOMContentLoaded', function() {
    const inquiryButtons = document.querySelectorAll('.btn-secondary-outline');
    
    inquiryButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const productCard = this.closest('.product-card');
            const productName = productCard.querySelector('h3').textContent;
            
            // Store product name and redirect to contact form
            sessionStorage.setItem('inquiryProduct', productName);
            window.location.href = 'contact.html?product=' + encodeURIComponent(productName);
        });
    });
});

// Auto-fill product name in contact form if coming from product inquiry
window.addEventListener('load', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const inquiryParam = urlParams.get('inquiry');
    const request = urlParams.get('request');
    const product = urlParams.get('product');
    const inquirySelect = document.getElementById('inquiry');
    const subjectInput = document.getElementById('subject');
    const requestItemInput = document.getElementById('requestItem');

    const getSubjectForInquiry = (inquiryType) => {
        const selectedItem = requestItemInput ? requestItemInput.value.trim() : '';
        let inquiryLabel = '';

        switch (inquiryType) {
            case 'spare-parts':
                inquiryLabel = 'Request Spares';
                break;
            case 'product':
                inquiryLabel = 'Product Information Request';
                break;
            case 'service':
                inquiryLabel = 'Service Request';
                break;
            case 'quote':
                inquiryLabel = 'Request for Quote';
                break;
            case 'support':
                inquiryLabel = 'Technical Support Request';
                break;
            case 'general':
                inquiryLabel = 'General Inquiry';
                break;
            default:
                inquiryLabel = '';
        }

        if (!inquiryLabel) {
            return '';
        }

        return selectedItem ? inquiryLabel + ': ' + selectedItem : inquiryLabel;
    };

    const syncSubjectWithInquiry = () => {
        if (!subjectInput || !inquirySelect) {
            return;
        }
        subjectInput.value = getSubjectForInquiry(inquirySelect.value);
    };

    if (request && requestItemInput) {
        requestItemInput.value = request;
    }

    if (inquiryParam === 'spare-parts') {
        if (inquirySelect) {
            inquirySelect.value = 'spare-parts';
        }
        syncSubjectWithInquiry();
    }
    
    if (product && subjectInput) {
        if (requestItemInput && !requestItemInput.value) {
            requestItemInput.value = product;
        }
        if (inquirySelect) {
            inquirySelect.value = 'product';
        }
        syncSubjectWithInquiry();
    }

    if (inquirySelect && subjectInput) {
        inquirySelect.addEventListener('change', syncSubjectWithInquiry);

        if (!subjectInput.value.trim()) {
            syncSubjectWithInquiry();
        }
    }
});

// Navbar scroll effect
window.addEventListener('scroll', function() {
    const header = document.querySelector('header');
    if (window.scrollY > 100) {
        header.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.15)';
    } else {
        header.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)';
    }
});

// Add animation classes
document.addEventListener('DOMContentLoaded', function() {
    const elements = document.querySelectorAll('.hero, .features-grid, .products-grid');
    
    elements.forEach((element, index) => {
        element.style.animation = `fadeIn 0.6s ease-out ${index * 0.1}s both`;
    });
});
