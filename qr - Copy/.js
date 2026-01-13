
        let nextButton = document.getElementById('next');
        let prevButton = document.getElementById('prev');
        let carousel = document.querySelector('.carousel');
        let listHTML = document.querySelector('.carousel .list');
        // Select all newly added .seeMore buttons
        let seeMoreButtons = document.querySelectorAll('.seeMore'); 
        let backButton = document.getElementById('back');
      
        
        // --- Auto-Slide Logic Variables ---
        let autoSlideTimer; 
        const autoSlideInterval = 5000; // 5 seconds
        // ----------------------------------
        
        // **
        //  * Starts the automatic carousel slide timer.
        //  */
        function startAutoSlide() {
            // Clear any existing timer first
            clearInterval(autoSlideTimer); 
            // Only start auto-slide if not in detail view
            if (!carousel.classList.contains('showDetail')) {
                autoSlideTimer = setInterval(() => {
                    showSlider('next');
                }, autoSlideInterval);
            }
        }

        /**
         * Resets the automatic slide timer on manual interaction.
         */
        function resetAutoSlide() {
            clearInterval(autoSlideTimer);
            startAutoSlide();
        }

        window.onload = startAutoSlide; // Start when the page loads

        nextButton.onclick = function(){
            showSlider('next');
            resetAutoSlide(); // Reset timer
        }
        prevButton.onclick = function(){
            showSlider('prev');
            resetAutoSlide(); // Reset timer
        }


        nextButton.onclick = function(){
            showSlider('next');
        }
        prevButton.onclick = function(){
            showSlider('prev');
        }

        let unAcceppClick;
        /**
         * Shifts the items in the list (DOM manipulation) and triggers CSS transitions.
         * @param {string} type - 'next' or 'prev'
         */
        const showSlider = (type) => {
            // Temporarily disable buttons during animation
            nextButton.style.pointerEvents = 'none';
            prevButton.style.pointerEvents = 'none';

            // Remove previous direction classes
            carousel.classList.remove('next', 'prev');
            let items = document.querySelectorAll('.carousel .list .item');
            
            if(type === 'next'){
                // Move the first item to the end
                listHTML.appendChild(items[0]);
                carousel.classList.add('next'); // Trigger next animation
            } else {
                // Move the last item to the beginning
                listHTML.prepend(items[items.length - 1]);
                carousel.classList.add('prev'); // Trigger prev animation
            }

            // Clear previous timeout and set a new one to re-enable clicks
            clearTimeout(unAcceppClick);
            unAcceppClick = setTimeout(()=>{
                nextButton.style.pointerEvents = 'auto';
                prevButton.style.pointerEvents = 'auto';
                // Important: remove the direction class after animation to prepare for the next click
                carousel.classList.remove('next', 'prev'); 
            }, 1100); // 1100ms matches the longest animation-delay (1.1s) plus a small buffer
        }

        /**
         * Event listener for 'SEE MORE' buttons to show the detail view.
         */
        seeMoreButtons.forEach((button) => {
            button.onclick = function(){
                // Stop any ongoing carousel transitions
                carousel.classList.remove('next', 'prev');
                // Add showDetail class to trigger the detail view CSS
                carousel.classList.add('showDetail');
            }
        });

        /**
         * Event listener for the 'BACK TO LIST' button.
         */
        backButton.onclick = function(){
            // Remove the showDetail class to return to the carousel view
            carousel.classList.remove('showDetail');
        }
   