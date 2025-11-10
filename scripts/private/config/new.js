'use strict';

//Non Document dependent function calls:
//On every site with according action (redirectToLogin|redirectToDashboard|null)
checkToken(null, 'redirectToLogin');

/*
# config/new.js

Purpose:
- Logic of the new config page
*/

//Constants:
const userId = localStorage.getItem('uid');
const form = document.getElementById('new-config-form');
let configName = document.querySelector('#config-name');
let configCar = document.querySelector('#config-car');
let configEngine = document.querySelector('#config-engine');
let configTires = document.querySelector('#config-tires');
let configBrakes = document.querySelector('#config-brakes');
let configFrontspoiler = document.querySelector('#config-frontspoiler');
let configHeckspoiler = document.querySelector('#config-heckspoiler');


//Functions:

async function preCheck() {
    // check if the car exists
    let carId = configCar.value;
    if (carId === '') {
        notifyUser('Please select a car');
        return false;
    }
    let check = await request('GET', `/api/car/${carId}`);
    if (check instanceof Error) {
        handleError(check, 'Invalid Car. Please Reload this Page.', false);
        return false;
    }
    return true
}

async function fillInSelects() {
    let allCars = await request('GET', '/api/car/all');
    if (allCars.length === 0 || allCars instanceof Error) {
        handleError(allCars, 'Error loading cars', true);
        return;
    }
    for (let car of allCars) {
        let option = document.createElement('option');
        option.value = car.id;
        option.textContent = car.modelName + " (" + car.price + "$)";
        configCar.appendChild(option);
    }

    let allCategories = await request('GET', '/api/category/all');
    if (allCategories.length === 0 || allCategories instanceof Error) {
        handleError(allCategories, 'Error loading categories', true);
        return;
    }
    for (let category of allCategories) {
        let allTuningparts = await request('GET', `/api/tuningpart/all?category=${category.id}`);
        if (allTuningparts.length === 0 || allTuningparts instanceof Error) {
            handleError(allTuningparts, 'Error loading tuningparts', true);
            return;
        }
        let tuningSelect = document.getElementById(`config-${category.name}`.toLowerCase());
        for (let tuningpart of allTuningparts) {
            let option = document.createElement('option');
            option.value = tuningpart.id;
            option.textContent = tuningpart.name + " (" + tuningpart.priceBonus + "$)";
            tuningSelect.appendChild(option);
        }
    }
}

// Main Function
document.addEventListener('DOMContentLoaded', async () => {
    await fillInSelects();

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!await preCheck()) {
            return;
        }
        let data = {
            name: configName.value,
            carId: configCar.value,
            engineId: configEngine.value ? configEngine.value : null,
            tiresId: configTires.value ? configTires.value : null,
            brakesId: configBrakes.value ? configBrakes.value : null,
            frontspoilerId: configFrontspoiler.value ? configFrontspoiler.value : null,
            heckspoilerId: configHeckspoiler.value ? configHeckspoiler.value : null,
            userId
        }
        let response = await request('POST', '/api/config/', data);
        if (response instanceof Error) {
            handleError(response, 'Error creating config', true);
            return;
        }
        redirectToSite(`/pages/config/?notify=${encodeURI('Successfully created a new Configuration')}&id=${response.id}`);
    });
});
