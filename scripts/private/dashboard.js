'use strict';

//Non Document dependent function calls:
checkToken(null, 'redirectToLogin');

/*
# dashboard.js

Purpose:
- logic of the dashboard 
*/

//Constants:
const username = localStorage.getItem('username');
const headerTitle = document.querySelector('#header-title');
const confsList = document.querySelector('#confs-list');
let page = 0;
let endOfList = false;
let loading = false;

//Functions:
function handleResponse(configs) {
    if (configs) {
        configs.forEach((config) => {
            let configElement = document.createElement('article');
            let configHeader = document.createElement('div');
            let configTitle = document.createElement('h2');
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

async function updateList() {
    if (endOfList || loading) {
        return;
    }
    page++;
    loading = true;
    let confs = await request('GET', '/api/Config/all?limit=10&page=' + page + "&sort=newest");
    if (!(confs instanceof Error) && confs.list.length !== 0) {
        handleResponse(confs.list);
    } else if (confs.list.length === 0) {
        if (page === 1) {
            let header = document.querySelector('main h1');
            header.innerHTML = 'No configs to display<br><a href="/pages/config/new">Create One Now!</a>';
            header.style.textAlign = 'center';

            endOfList = true;
            loading = false;
            return;
        }
        let noMoreconfsList = document.createElement('p');
        noMoreconfsList.classList.add('no-more-confs');
        noMoreconfsList.innerText = 'No more configs to display🙂';
        confsList.appendChild(noMoreconfsList);
        endOfList = true;
    } else if ((confs instanceof Error)) {
        handleError(confs, confs.message, false);
    }
    loading = false;
}

function doAdminStuff() {
    let adminButton = document.createElement('button');
    adminButton.innerText = 'Admin Panel';
    adminButton.classList.add('admin-button');

    adminButton.addEventListener('click', () => {
        redirectToSite('/pages/admin/dashboard');
    });

    document.querySelector('#main-section').prepend(adminButton);

}

// Main Function

document.addEventListener('DOMContentLoaded', () => {
    headerTitle.innerText = `Welcome, ${username}`;

    if (localStorage.getItem('role') === "Administrator") {
        doAdminStuff();
    }
    updateList().then().catch((error) => {
        handleError(error, error.message, true)
    });

    window.addEventListener('scroll', () => {
        if (endOfList) {
            return;
        }
        if (window.innerHeight + window.scrollY >= confsList.offsetHeight * 0.999999) {
            updateList().then().catch((error) => {
                handleError(error, error.message, true);
            });
        }
    });
});