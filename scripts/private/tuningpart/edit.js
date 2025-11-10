'use strict';

// Non Document dependent function calls:
authCheck();
setInterval(() => {
    (async () => {
        //await authCheck();
    })();
}, 1750);

// Constants:
const tuningpartEndpoint = '/api/tuningpart/';
const form = document.querySelector('#tuningpart-form');
let tuningpartName = document.querySelector('#tuningpart-name');
let tuningpartPriceBonus = document.querySelector('#tuningpart-priceBonus');
let tuningpartHorsepowerBonus = document.querySelector('#tuningpart-horsepowerBonus');
let tuningpartWeightBonus = document.querySelector('#tuningpart-weightBonus');
let tuningpartSpeedBonus = document.querySelector('#tuningpart-speedBonus');
let tuningpartPicture = document.querySelector('#tuningpart-picture');
let tuningpartCategory = document.querySelector('#tuningpart-category');

// Functions:
async function authCheck() {
    let role = localStorage.getItem('role');
    if (role !== 'Administrator' || !(await checkToken(null, null))) {
        logout()
    }
}

async function loadTuningpartData(tuningpartId) {
    try {
        const tuningpart = await request('GET', `${tuningpartEndpoint}${tuningpartId}`);
        if (tuningpart instanceof Error) throw tuningpart;
        debugger

        // Populate form fields
        tuningpartName.value = tuningpart.name;
        tuningpartPriceBonus.value = tuningpart.priceBonus;
        tuningpartHorsepowerBonus.value = tuningpart.horsepowerBonus;
        tuningpartWeightBonus.value = tuningpart.weightBonus;
        tuningpartSpeedBonus.value = tuningpart.speedBonus;
        tuningpartPicture.value = tuningpart.picture;
        const categoryOption = Array.from(tuningpartCategory.options).find(option => option.value === tuningpart.category.id.toString());
        if (categoryOption) {
            categoryOption.selected = true;
        }
    } catch (error) {
        redirectToSite(`/pages/dashboard?error=${encodeURI('Invalid tuning part ID')}`);
    }
}

async function fillInCategorySelect() {
    try {
        const allCategories = await request('GET', '/api/category/all');
        if (allCategories instanceof Error) throw allCategories;

        for (let category of allCategories) {
            let option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            tuningpartCategory.appendChild(option);
        }
    } catch (error) {
        handleError(error, 'Failed to load categories.', true);
    }
}

// Main Function
document.addEventListener('DOMContentLoaded', async () => {
    const tuningpartId = getURLParam('id');
    await fillInCategorySelect();
    if (!(tuningpartId instanceof Error)) {
        await loadTuningpartData(tuningpartId);
    }

    const onSave = getURLParam('onSave');
    if (onSave instanceof Error && tuningpartId instanceof Error) {
        redirectToSite('/pages/dashboard');
    }
    if (onSave === 'return' && tuningpartId instanceof Error) {
        document.querySelector('#tuningpart-modal-title').innerText = 'New Tuning Part';
        document.querySelector('#save-tuningpart-btn').innerText = 'Save and Return';
    } else if (onSave === 'return' && !(tuningpartId instanceof Error)) {
        document.querySelector('#tuningpart-modal-title').innerText = 'Edit Tuning Part';
        document.querySelector('#save-tuningpart-btn').innerText = 'Save Changes and Return';
    }
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Validate form inputs
        if (!tuningpartName.value || !tuningpartPriceBonus.value || !tuningpartHorsepowerBonus.value || !tuningpartWeightBonus.value || !tuningpartSpeedBonus.value || !tuningpartPicture.value) {
            handleError(new Error('All fields are required.'), 'Please fill in all fields.', false);
            return;
        }

        if (isNaN(tuningpartPriceBonus.value) || isNaN(tuningpartHorsepowerBonus.value) || isNaN(tuningpartWeightBonus.value) || isNaN(tuningpartSpeedBonus.value)) {
            handleError(new Error('Invalid number format.'), 'Please enter valid numbers.', false);
            return;
        }

        let pictureCheck = await fetch(tuningpartPicture.value);
        if (!pictureCheck.ok) {
            handleError(new Error('Invalid picture URL.'), 'Please enter a valid picture URL.', false);
            return;
        }

        if (await confirmAction('Are you sure you want to save this tuning part?', 'Save', 'Cancel') === false) {
            return;
        }

        const tuningpartData = {
            name: tuningpartName.value,
            price: parseFloat(tuningpartPriceBonus.value),
            horsepowerBonus: parseInt(tuningpartHorsepowerBonus.value),
            weightBonus: parseInt(tuningpartWeightBonus.value),
            speedBonus: parseInt(tuningpartSpeedBonus.value),
            picture: tuningpartPicture.value,
            category: tuningpartCategory.value
        };

        try {
            let response;
            if (tuningpartId instanceof Error) {
                response = await request('POST', tuningpartEndpoint, tuningpartData);
            } else {
                response = await request('PUT', `${tuningpartEndpoint}${tuningpartId}`, tuningpartData);
            }

            if (response instanceof Error) {
                handleError(response, 'Failed to save tuning part.', true)
                return;
            }
            if (onSave === 'return') {
                window.close();
            }

        } catch (error) {
            handleError(error, 'Failed to save tuning part.', true);
        }
    });
});