document.addEventListener('DOMContentLoaded', () => {
    const catalogueBody = document.getElementById('catalogue-body');
    const sortFilter = document.getElementById('sort-filter');
    const catalogueTitle = document.getElementById('catalogue-title');
    const noResultsMessage = document.getElementById('no-results-message');

    let allBooks = [];

    async function fetchBooks() {
        try {
            // --- THE CRITICAL CHANGE IS HERE ---
            // This path should now work correctly from within the iframe.
            const response = await fetch('books.json');

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status} - ${response.statusText}`);
            }
            allBooks = await response.json();
            displayBooks(allBooks);
        } catch (error) {
            console.error("--- FETCH FAILED ---");
            console.error(error);
            catalogueTitle.textContent = "Error Loading Books";
            noResultsMessage.innerHTML = `
                <p class="font-bold text-red-600">Failed to load the book catalogue.</p>
                <p class="text-sm text-gray-500 mt-2">
                    Please ensure the <strong>books.json</strong> file exists in the same main directory as your HTML files.
                    <br>
                    Check the browser's developer console (press F12) for more details.
                </p>
            `;
            noResultsMessage.classList.remove('hidden');
        }
    }

    function displayBooks(books) {
        catalogueBody.innerHTML = '';
        const params = new URLSearchParams(window.location.search);
        const category = params.get('category');
        const searchTerm = params.get('search');
        let filteredBooks = books;

        if (category) {
            catalogueTitle.textContent = `${category.toUpperCase()} Book Catalogue`;
            filteredBooks = books.filter(book => book.category === category);
        } else if (searchTerm) {
            catalogueTitle.textContent = `Search Results for "${searchTerm}"`;
            filteredBooks = books.filter(book =>
                book.title.toLowerCase().includes(searchTerm.toLowerCase())
            );
        } else {
            catalogueTitle.textContent = "All Books Catalogue";
        }

        if (filteredBooks.length === 0) {
            noResultsMessage.textContent = 'No books found matching your criteria.';
            noResultsMessage.classList.remove('hidden');
        } else {
            noResultsMessage.classList.add('hidden');
        }

        filteredBooks.forEach(book => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><img src="${book.image}" alt="${book.title} Cover" class="w-20 rounded shadow-sm"></td>
                <td class="font-semibold">${book.title}</td>
                <td>${book.author}</td>
                <td>${book.publisher}</td>
                <td class="price-text">₹${book.price.toFixed(2)}</td>
                <td>
                    <button class="add-to-cart-btn" data-id="${book.id}" data-title="${book.title}" data-author="${book.author}" data-price="${book.price}" data-image="${book.image}">Add to Cart</button>
                    <button class="add-to-wishlist-btn mt-2" data-id="${book.id}" data-title="${book.title}" data-author="${book.author}" data-price="${book.price}" data-image="${book.image}">Add to Wishlist</button>
                </td>
            `;
            catalogueBody.appendChild(row);
        });

        attachButtonListeners();
    }

    function attachButtonListeners() {
        document.querySelectorAll('.add-to-cart-btn').forEach(button => {
            button.addEventListener('click', e => {
                const bookData = e.target.dataset;
                let cart = JSON.parse(localStorage.getItem('cart')) || [];
                const existingIndex = cart.findIndex(item => item.id === bookData.id);
                if (existingIndex > -1) {
                    cart[existingIndex].quantity++;
                } else {
                    cart.push({ ...bookData, quantity: 1 });
                }
                localStorage.setItem('cart', JSON.stringify(cart));
                window.parent.postMessage('update-cart-icon', '*');
                e.target.textContent = 'Added!';
                e.target.disabled = true;
                setTimeout(() => {
                    e.target.textContent = 'Add to Cart';
                    e.target.disabled = false;
                }, 2000);
            });
        });

        document.querySelectorAll('.add-to-wishlist-btn').forEach(button => {
            const bookId = button.dataset.id;
            const wishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
            if (wishlist.some(item => item.id === bookId)) {
                button.textContent = 'In Wishlist';
                button.disabled = true;
            }
            button.addEventListener('click', e => {
                const bookData = e.target.dataset;
                let currentWishlist = JSON.parse(localStorage.getItem('wishlist')) || [];
                if (!currentWishlist.some(item => item.id === bookData.id)) {
                    currentWishlist.push(bookData);
                    localStorage.setItem('wishlist', JSON.stringify(currentWishlist));
                }
                e.target.textContent = 'In Wishlist';
                e.target.disabled = true;
            });
        });
    }

    function sortCatalogue() {
        const sortValue = sortFilter.value;
        let booksToSort = [...allBooks];
        if (sortValue !== 'default') {
            booksToSort.sort((a, b) => {
                return (sortValue === 'price-asc') ? a.price - b.price : b.price - a.price;
            });
        }
        displayBooks(booksToSort);
    }

    sortFilter.addEventListener('change', sortCatalogue);

    fetchBooks();
});