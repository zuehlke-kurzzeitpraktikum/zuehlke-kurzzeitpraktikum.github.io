'use strict';

//Non Document dependent function calls:
//On every site with according action (redirectToLogin|redirectToDashboard|null)
checkToken(null, 'redirectToLogin');

async function authCheck() {
    let role = localStorage.getItem('role');
    if (role !== 'Administrator' || !(await checkToken(null, null))) {
        logout()
    }
}

setInterval(() => {
    (async () => {
        //await authCheck();
    })();
}, 1750);

/*
# edit.js

Purpose:
- Logic of the Edit page for tuningparts
*/

//Constants:
const configEndpoint = '/api/Config/';
const form = document.querySelector('#edit-config-form');
let configName = document.querySelector('#config-name');
let configCar = document.querySelector('#config-car');
let configEngine = document.querySelector('#config-engine');
let configTires = document.querySelector('#config-tires');
let configBrakes = document.querySelector('#config-brakes');
let configFrontspoiler = document.querySelector('#config-frontspoiler');
let configHeckspoiler = document.querySelector('#config-heckspoiler');


//Functions:


async function loadConfigData(configId) {
    try {
        const config = await request('GET', `${configEndpoint}${configId}`);
        if (config instanceof Error) throw config;

        // Populate form fields
        configName.value = config.name;
        configCar.value = config.car.id;
        if (config.engine) configEngine.value = config.engine.id;
        if (config.tires) configTires.value = config.tires.id;
        if (config.brakes) configBrakes.value = config.brakes.id;
        if (config.frontspoiler) configFrontspoiler.value = config.frontspoiler.id;
        if (config.heckspoiler) configHeckspoiler.value = config.heckspoiler.id;
    } catch (error) {
        handleError(error, 'Failed to load configuration data.', true);
    }
}

async function fillInSelects() {
    try {
        const allCars = await request('GET', '/api/car/all');
        if (allCars instanceof Error) throw allCars;

        for (let car of allCars) {
            let option = document.createElement('option');
            option.value = car.id;
            option.textContent = `${car.modelName} (${car.price}$)`;
            configCar.appendChild(option);
        }

        const allCategories = await request('GET', '/api/category/all');
        if (allCategories instanceof Error) throw allCategories;

        for (let category of allCategories) {
            const allTuningParts = await request('GET', `/api/tuningpart/all?category=${category.id}`);
            if (allTuningParts instanceof Error) throw allTuningParts;

            const tuningSelect = document.querySelector(`#config-${category.name.toLowerCase()}`);
            for (let part of allTuningParts) {
                let option = document.createElement('option');
                option.value = part.id;
                option.textContent = `${part.name} (${part.priceBonus}$)`;
                tuningSelect.appendChild(option);
            }
        }
    } catch (error) {
        handleError(error, 'Failed to load select options.', true);
    }
}

// Main Function
document.addEventListener('DOMContentLoaded', async () => {
    const configId = getURLParam('id');
    if (configId instanceof Error) {
        redirectToSite('/pages/dashboard?error=Invalid+Configuration+ID');
        return;
    }

    const actionOnSave = getURLParam('onSave');
    if (!(actionOnSave instanceof Error)) {
        if (actionOnSave === 'return') {
            document.querySelector('button[type="submit"]').innerText = 'Save Changes and Return';
        }
    }

    await fillInSelects();
    await loadConfigData(configId);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (await confirmAction('Are you sure you want to update this configuration with the new data?', 'Update', 'Cancel') === false) {
            return;
        }
        try {
            const response = await request('PUT', `${configEndpoint}${configId}`, {
                name: configName.value,
                carId: configCar.value,
                engineId: configEngine.value || null,
                tiresId: configTires.value || null,
                brakesId: configBrakes.value || null,
                frontspoilerId: configFrontspoiler.value || null,
                heckspoilerId: configHeckspoiler.value || null,
                userId: localStorage.getItem('uid')
            });
            if (response instanceof Error) throw response;

            if (!(actionOnSave instanceof Error)) {
                if (actionOnSave === 'return') {
                    window.close()
                }
            }

            redirectToSite(`/pages/config/?notify=${encodeURI('Configuration updated successfully')}&id=${configId}`);
        } catch (error) {
            handleError(error, 'Failed to update configuration.', true);
        }
    });
});
