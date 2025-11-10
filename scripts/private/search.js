'use strict';

//Non Document dependent function calls:
//On every site with according action (redirectToLogin|redirectToDashboard|null)
checkToken(null, 'redirectToLogin');

/*
# search.js

Purpose:
- Short summary what is in here
*/

//Constants:
let searchArea = document.querySelector('form');
let query = searchArea.querySelector('#search-query').value.toLowerCase();
let confsList = document.querySelector('#results');
let loading = false;

//Functions:
async function updateList() {
    if (loading) {
        return;
    }
    loading = true;
    query = encodeURI(searchArea.querySelector('#search-query').value.toLowerCase());
    if (query) {
        history.pushState(null, '', `?query=${query}`);
        let response = await request('GET', `/api/config/all?query=${query}&sort=newest`);
        if (!(response instanceof Error) && response.length !== 0) {
            handleResponse(response);
        } else if (response.length === 0) {
            confsList.innerHTML = '<p style="font-size: larger">No Results to show</p>';
        } else {
            handleError(response, 'Please try again', true);
        }
    } else {
        // Remove the query parameter from the URL
        history.replaceState(null, '', window.location.pathname);
        confsList.innerHTML = '<p style="font-size: larger">Please use the searchbar to search for configs</p>';
    }
    loading = false;
}

function handleResponse(configs) {
    confsList.innerHTML = ''; // Clear previous results
    if (configs) {
        configs.forEach((config) => {
            let configElement = document.createElement('article');
            let configHeader = document.createElement('div');
            let configTitle = document.createElement('h3');
            let configCar = document.createElement('p');
            let configCreatedAt = document.createElement('p');
            let configImage = document.createElement('img');
            let configGUID = config.id;

            // Populate the elements with data
            configTitle.innerText = config.name;
            configCar.innerText = `Car: ${config.car?.modelName || 'No car assigned'}`;
            configCreatedAt.innerText = `Created At: ${new Date(config.createdAt).toLocaleString()}`;
            configImage.src = config.car.picture;
            configImage.alt = config.car.modelName;

            // Add classes for styling
            configHeader.classList.add('config-header');
            configCar.classList.add('config-car');
            configCreatedAt.classList.add('config-created-at');
            configImage.classList.add('config-image');

            // Append child elements
            configHeader.appendChild(configTitle);
            configHeader.appendChild(configCar);
            configHeader.appendChild(configCreatedAt);
            configHeader.appendChild(configImage);

            configElement.appendChild(configHeader);

            // Add click event to redirect to the config details page
            configElement.addEventListener('click', () => {
                redirectToSite(`/pages/config?id=${configGUID}`);
            });

            configElement.classList.add('config');
            confsList.appendChild(configElement);
        });
    }
}

// Main Function
document.addEventListener('DOMContentLoaded', () => {
    // Check if a query parameter exists in the URL
    const params = new URLSearchParams(window.location.search);
    const queryParam = params.get('query');

    if (queryParam) {
        // Update the search input field with the query parameter
        const searchInput = document.querySelector('#search-query');
        searchInput.value = decodeURIComponent(queryParam);

        // Trigger the search with the query parameter
        updateList().then().catch((error) => {
            handleError(error, error.message, true);
        });
    }

    // Add event listeners for search functionality
    searchArea.addEventListener('submit', (e) => {
        e.preventDefault();
        updateList().then().catch((error) => {
            handleError(error, error.message, true);
        });
    });

    document.querySelector('#search-button').addEventListener('click', () => {
        updateList().then().catch((error) => {
            handleError(error, error.message, true);
        });
    });

    document.querySelector('#search-query').addEventListener('input', () => {
        updateList().then().catch((error) => {
            handleError(error, error.message, true);
        });
    });


});