'use strict';

//Non Document dependent function calls:
//On every site with according action (redirectToLogin|redirectToDashboard|null)
checkToken(null, 'redirectToLogin');

/*
# config.js

Purpose:
- logic of the config
*/

//Constants:

//Functions:

function displayConfigDetails(config) {
    const article = document.querySelector('#config-article');

    // Create the main container
    const container = document.createElement('div');
    container.classList.add('config-container');

    // Header Section
    let leftHeader = document.createElement('div');
    leftHeader.classList.add('left-header');

    let headerTitle = document.querySelector('#config-title');
    headerTitle.innerText = config.name;

    let headerChartsHeader = document.querySelector('#config-car-name');
    headerChartsHeader.innerText = 'Car: ' + config.car.modelName;

    let headerImage = document.createElement('img');
    headerImage.src = config.car.picture;
    headerImage.alt = config.car.modelName;

    headerImage.classList.add('config-image');
    let header = document.querySelector('#header');

    //Append and prepend child elements to Header Section
    leftHeader.append(headerImage);

    header.prepend(leftHeader);

    article.prepend(header);
    article.prepend(headerTitle);

    // tuningparts Sections
    const parts = [
        {name: 'Engine', data: config.engine},
        {name: 'Tires', data: config.tires},
        {name: 'Front Spoiler', data: config.frontspoiler},
        {name: 'Heck Spoiler', data: config.heckspoiler},
        {name: 'Brakes', data: config.brakes}
    ];

    if (config.engine != null || config.tires != null || config.frontspoiler != null || config.heckspoiler != null || config.brakes != null) {

        parts.forEach(part => {
            let configData = null;
            if (part.name === "Engine" && config.engine) {
                configData = config.engine;
            } else if (part.name === "Tires" && config.tires) {
                configData = config.tires;
            } else if (part.name === "Front Spoiler" && config.frontspoiler) {
                configData = config.frontspoiler;
            } else if (part.name === "Heck Spoiler" && config.heckspoiler) {
                configData = config.heckspoiler;
            } else if (part.name === "Brakes" && config.brakes) {
                configData = config.brakes;
            }

            if (configData) {
                const section = createConfigSection(
                    part.name,
                    configData.name,
                    configData.picture,
                    [
                        `Price: $${configData.priceBonus.toLocaleString()}`,
                        configData.horsepowerBonus
                            ? `Horsepower Bonus: <span style="color: ${configData.horsepowerBonus < 0 ? 'red' : 'green'};">${configData.horsepowerBonus > 0 ? '+' : ''}${configData.horsepowerBonus} HP</span>`
                            : null,
                        configData.weightBonus
                            ? `Weight Bonus: <span style="color: ${configData.weightBonus < 0 ? 'green' : 'red'};">${configData.weightBonus > 0 ? '+' : ''}${configData.weightBonus} kg</span>`
                            : null,
                        configData.speedBonus
                            ? `Speed Bonus: <span style="color: ${configData.speedBonus < 0 ? 'red' : 'green'};">${configData.speedBonus > 0 ? '+' : ''}${configData.speedBonus} km/h</span>`
                            : null
                    ].filter(Boolean)
                );
                container.appendChild(section);
            }
        });

    } else {
        const noTuningParts = document.createElement('h3');
        noTuningParts.classList.add('no-tuning-parts');
        noTuningParts.innerHTML = "No additional tuningparts are added🙂";
        container.append(noTuningParts);
    }

    article.appendChild(container);
}

function createConfigSection(title, name, imageUrl, details) {
    const section = document.createElement('div');
    section.classList.add('config-section');

    const header = document.createElement('h2');
    header.innerText = title;
    section.appendChild(header);

    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = name;
    section.appendChild(image);

    const nameElement = document.createElement('h3');
    nameElement.innerText = name;
    section.appendChild(nameElement);

    const detailsList = document.createElement('ul');
    details.forEach(detail => {
        const listItem = document.createElement('li');
        listItem.innerHTML = detail;
        detailsList.appendChild(listItem);
    });
    section.appendChild(detailsList);

    return section;
}

// Main Function
document.addEventListener('DOMContentLoaded', async () => {

    let configId = getURLParam('id');
    if (configId instanceof Error) {
        redirectToSite('/pages/dashboard');
    }

    let config = await request('GET', `/api/Config/${configId}`);
    if (config instanceof Error) {
        handleError(config, config.message, true);
    }

    // Event listeners for buttons
    document.querySelector('#sidebar-delete').addEventListener('click', async () => {
        const confirmed = await confirmAction('Are you sure you want to delete this config?', 'Delete', 'Cancel');
        if (confirmed) {
            let response = await request('DELETE', `/api/Config/${configId}`);
            if (response instanceof Error) {
                handleError(response, response.message, true);
            } else {
                redirectToSite(`/pages/dashboard?notify=${encodeURI("Successfully deleted config!")}`);
            }
        }
    });

    document.querySelector('#sidebar-update').addEventListener('click', async () => {
        redirectToSite(`/pages/config/edit?id=${configId}`);
    });

    displayConfigDetails(config);


});
