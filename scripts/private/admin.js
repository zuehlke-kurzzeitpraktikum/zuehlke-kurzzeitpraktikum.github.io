'use strict';

//Non Document dependent function calls:
authCheck();
setInterval(() => {
    (async () => {
        await authCheck();
    })();
}, 1750);

/*
# admin.js

Purpose:
- admin actions
*/

//Constants:
let currentUserPage = 1;
const usersPerPage = 5;
let currentConfigPage = 1;
const configsPerPage = 3;
let currentCarPage = 1;
const carsPerPage = 5;
let currentTuningpartPage = 1;
const tuningpartsPerPage = 5;
let currentCategoryPage = 1;
const categoriesPerPage = 5;

const categoryEndpoint = '/api/category/';
const categoryTableBody = document.querySelector('#category-table tbody');
const categoryModal = document.querySelector('#category-modal');
const categoryNameInput = document.querySelector('#category-name');
const categoryIdInput = document.querySelector('#category-id');
const addCategoryButton = document.querySelector('#add-category');
const saveCategoryButton = document.querySelector('#save-category-btn');
const closeCategoryModalButton = document.querySelector('#close-category-modal');
const categoryPrevPageButton = document.querySelector('#category-prev-page');
const categoryNextPageButton = document.querySelector('#category-next-page');


//Functions:
async function authCheck() {
    await checkToken(null, null);
    let role = localStorage.getItem('role');
    if (role !== 'Administrator') {
        logout()
    }
}

// Region: User management functions
async function loadUserTable(page = 1) {
    if (page <= 0) page = 1; // Prevent invalid page numbers

    let allUsers = await request('GET', `/auth/api/user/all?page=${page}&limit=${usersPerPage}`);
    const tableBody = document.querySelector('#user-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    if (allUsers instanceof Error || allUsers.list.length <= 1) {
        tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No users found</td></tr>';
        updateUserPageControls(page, allUsers.totalPages || 1); // Update controls even if no users
        return;
    }

    allUsers.list.forEach(user => {
        if (user.id === localStorage.getItem('uid')) return; // Skip the current user

        let row = document.createElement('tr');
        row.innerHTML = `
            <td style="width: 3px;"><input type="checkbox" class="user-select"></td>
            <td contenteditable="false" class="editable">${user.username}</td>
            <td contenteditable="false" class="editable"><a href="mailto:${user.email}">${user.email}</a></td>
            <td>${user.role}</td>
            <td class="actions">
                <button class="delete-btn">
                    <i class="fas fa-trash"></i> Delete
                </button>
                <button class="edit-btn">
                    <i class="fas fa-file-alt"></i> Edit
                </button>
                <button class="reset-btn" disabled>
                    <i class="fas fa-times"></i> Cancel
                </button>
                ${user.role === 'Administrator' ? `
                <button class="demote-btn">
                    <i class="fas fa-user-minus"></i> Demote
                </button>` : `
                <button class="promote-btn">
                    <i class="fas fa-user-shield"></i> Promote
                </button>`}
            </td>`;
        row.setAttribute('data-id', user.id);
        tableBody.appendChild(row);

        // Add event listeners for buttons
        row.querySelector('.delete-btn').addEventListener('click', async () => {
            if (!(await confirmAction('Are you sure you want to delete this user?', 'Delete User', 'Nevermind'))) {
                return;
            }
            let userId = row.getAttribute('data-id');
            let response = await request('DELETE', `/auth/api/user/${userId}`);
            if (!(response instanceof Error)) {
                row.remove();
            } else {
                handleError(response, 'Failed to delete user', true);
            }
        });

        row.querySelector('.edit-btn').addEventListener('click', async () => {
            let editableFields = row.querySelectorAll('.editable');
            let isEditing = row.querySelector('.edit-btn').innerText === 'Save';
            let cancelButton = row.querySelector('.reset-btn');

            if (isEditing) {
                // Save changes
                let updatedUser = {
                    username: editableFields[0].innerText.trim(),
                    email: editableFields[1].innerText.trim()
                };
                let userId = row.getAttribute('data-id');
                if (!(await confirmAction('Are you sure you want to save changes?', 'Save Changes', 'Cancel'))) {
                    return;
                }
                request('PUT', `/auth/api/user/${userId}`, updatedUser).then(response => {
                    if (!(response instanceof Error)) {
                        notifyUser('User updated successfully');
                        row.querySelector('.edit-btn').innerHTML = '<i class="fas fa-file-alt"></i> Edit';
                        cancelButton.disabled = true;
                        editableFields.forEach(field => field.setAttribute('contenteditable', 'false'));
                    } else {
                        handleError(response, response, false);
                    }
                });
            } else {
                // Enable editing
                row.querySelector('.edit-btn').innerHTML = '<i class="fas fa-save"></i> Save';
                cancelButton.disabled = false;
                editableFields.forEach(field => {
                    field.setAttribute('contenteditable', 'true');
                    field.dataset.originalValue = field.innerText; // Store original value
                });
            }
        });

        row.querySelector('.reset-btn').addEventListener('click', () => {
            let editableFields = row.querySelectorAll('.editable');
            editableFields.forEach(field => {
                field.innerText = field.dataset.originalValue; // Revert to original value
                field.setAttribute('contenteditable', 'false');
            });
            row.querySelector('.edit-btn').innerHTML = '<i class="fas fa-file-alt"></i> Edit';
            row.querySelector('.reset-btn').disabled = true;
        });
    });
    updateUserPageControls(currentUserPage, allUsers.totalPages);
}

document.querySelector('#user-table tbody').addEventListener('click', async (event) => {
    const target = event.target;
    const row = target.closest('tr');
    if (!row) return;

    const userId = row.getAttribute('data-id');

    // Handle demote button
    if (target.classList.contains('demote-btn')) {
        if (!(await confirmAction('Are you sure you want to demote this user?', 'Demote User', 'Nevermind'))) {
            return;
        }
        if (userId === localStorage.getItem('uid')) {
            handleError(new Error('Cannot demote yourself'), 'You cannot demote yourself', false);
            return;
        }
        const response = await request('POST', `/auth/api/user/${userId}/demote`);
        if (!(response instanceof Error)) {
            row.querySelector('td:nth-child(4)').innerText = 'User';
            target.outerHTML = `
                <button class="promote-btn">
                    <i class="fas fa-user-shield"></i> Promote
                </button>`;
        } else {
            handleError(response, 'Failed to demote user', true);
        }
    }

    // Handle promote button
    if (target.classList.contains('promote-btn')) {
        if (!(await confirmAction('Are you sure you want to promote this user?', 'Promote User', 'Nevermind'))) {
            return;
        }
        const response = await request('POST', `/auth/api/user/${userId}/promote`, {role: 'Administrator'});
        if (!(response instanceof Error)) {
            row.querySelector('td:nth-child(4)').innerText = 'Administrator';
            target.outerHTML = `
                <button class="demote-btn">
                    <i class="fas fa-user-minus"></i> Demote
                </button>`;
        } else {
            handleError(response, 'Failed to promote user', true);
        }
    }
});


function updateUserPageControls(page, totalPages) {
    let paginationContainer = document.querySelector('#pagination-controls');

    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'pagination-controls';
        paginationContainer.classList.add('pagination-controls');
        paginationContainer.style.display = 'flex';
        paginationContainer.style.justifyContent = 'center';
        paginationContainer.style.marginTop = '10px';
        document.querySelector('#user-list').appendChild(paginationContainer);
    }

    paginationContainer.innerHTML = ''; // Clear existing controls

    const prevButton = document.createElement('button');
    prevButton.innerHTML = '<i class="fas fa-angle-double-left"></i> Previous';
    prevButton.disabled = page <= 1; // Disable if on the first page or invalid page
    prevButton.addEventListener('click', async () => {
        if (page > 1) {
            currentUserPage--;
            await loadUserTable(currentUserPage);
        }
    });

    const nextButton = document.createElement('button');
    nextButton.innerHTML = 'Next <i class="fas fa-angle-double-right"></i>';
    nextButton.disabled = page >= totalPages || totalPages === 0; // Disable if on the last page or no pages exist
    nextButton.addEventListener('click', async () => {
        if (page < totalPages) {
            currentUserPage++;
            await loadUserTable(currentUserPage);
        }
    });

    paginationContainer.appendChild(prevButton);
    paginationContainer.appendChild(nextButton);
}

// endregion: End of user management functions

// Region: Configs management functions
async function loadConfigTable(page = 1) {
    if (page <= 0) page = 1; // Prevent invalid page numbers

    let allConfigs = await request('GET', `/api/config/all?page=${page}&limit=${configsPerPage}`);
    const tableBody = document.querySelector('#config-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    if (allConfigs instanceof Error || allConfigs.list.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No configs found</td></tr>';
        updateConfigPageControls(page, allConfigs.totalPages || 1); // Update controls even if no configs
        return;
    }

    allConfigs.list.forEach(config => {
        let row = document.createElement('tr');
        row.innerHTML = `
            <td style="width: 3px;"><input type="checkbox" class="config-select"></td>
            <td style="width: fit-content">${config.name}</td>
            <td style="width: 13%">${config.user.username}<br><span class="a-id">(${config.user.id})</span></td>
            <td style="width: fit-content">${config.car.modelName}<br><span class="a-id">(${config.car.id})</span></td>
            <td class="config-tuningparts" ">
                <div>Engine: ${config.engine ? config.engine.name + `<br><span class="a-id">(${config.engine.id})</span>` : `Default`}</div>
                <br>
                <div>Tires: ${config.tires ? config.tires.name + `<br><span class="a-id">(${config.tires.id})</span>` : `Default`}</div>
                <br>
                <div>Frontspoiler: ${config.frontspoiler ? config.frontspoiler.name + `<br><span class="a-id">(${config.frontspoiler.id})</span>` : `Default`}</div>
                <br>
                <div>Heckspoiler: ${config.heckspoiler ? config.heckspoiler.name + `<br><span class="a-id">(${config.heckspoiler.id})</span>` : `Default`}</div>
                <br>
                <div>Brakes: ${config.brakes ? config.brakes.name + `<br><span class="a-id">(${config.brakes.id})</span>` : `Default`}</div>
           
            </td>
            <td class="actions">
            
                <button class="edit-btn">
                    <i class="fas fa-file-alt"></i> Edit
                </button>
                <button class="delete-btn">
                    <i class="fas fa-trash"></i> Delete
                </button>
               
            </td>`;
        row.setAttribute('data-id', config.id);
        tableBody.appendChild(row);

        // Add event listener for delete button
        row.querySelector('.delete-btn').addEventListener('click', async () => {
            if (!(await confirmAction('Are you sure you want to delete this config?', 'Delete Config', 'Nevermind'))) {
                return;
            }
            let configId = row.getAttribute('data-id');
            let response = await request('DELETE', `/api/config/${configId}`);
            if (!(response instanceof Error)) {
                row.remove();
                notifyUser('Config deleted successfully');
            } else {
                handleError(response, 'Failed to delete config', true);
            }
        });

        row.querySelector('.edit-btn').addEventListener('click', async () => {
            let configId = row.getAttribute('data-id');
            let newWindow = window.open(`/pages/config/edit?id=${configId}&onSave=return`, '_blank');
            let interval = setInterval(() => {
                if (newWindow.closed) {
                    clearInterval(interval);
                    loadConfigTable(currentConfigPage);
                }
            }, 1000);
        });
    });

    updateConfigPageControls(currentConfigPage, allConfigs.totalPages);
}

function updateConfigPageControls(page, totalPages) {
    let paginationContainer = document.querySelector('#config-pagination-controls');

    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'config-pagination-controls';
        paginationContainer.classList.add('pagination-controls');
        paginationContainer.style.display = 'flex';
        paginationContainer.style.justifyContent = 'center';
        paginationContainer.style.marginTop = '10px';
        document.querySelector('#config-list').appendChild(paginationContainer);
    }

    paginationContainer.innerHTML = ''; // Clear existing controls

    const prevButton = document.createElement('button');
    prevButton.innerHTML = '<i class="fas fa-angle-double-left"></i> Previous';
    prevButton.disabled = page <= 1; // Disable if on the first page or invalid page
    prevButton.addEventListener('click', async () => {
        if (page > 1) {
            currentConfigPage--;
            await loadConfigTable(currentConfigPage);
        }
    });

    const nextButton = document.createElement('button');
    nextButton.innerHTML = 'Next <i class="fas fa-angle-double-right"></i>';
    nextButton.disabled = page >= totalPages || totalPages === 0; // Disable if on the last page or no pages exist
    nextButton.addEventListener('click', async () => {
        if (page < totalPages) {
            currentConfigPage++;
            await loadConfigTable(currentConfigPage);
        }
    });

    paginationContainer.appendChild(prevButton);
    paginationContainer.appendChild(nextButton);
}

// endregion: End of configs management functions

// Region: Car management functions
async function loadCarTable(page = 1) {
    if (page <= 0) page = 1; // Prevent invalid page numbers

    let allCars = await request('GET', `/api/car/all?page=${page}&limit=${carsPerPage}`);
    const tableBody = document.querySelector('#car-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    if (allCars instanceof Error || allCars.list.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No cars found</td></tr>';
        updateCarPageControls(page, 1); // Update controls even if no cars
        return;
    }

    allCars.list.forEach(car => {
        let row = document.createElement('tr');
        row.innerHTML = `
            <td style="width: 3px;"><input type="checkbox" class="car-select"></td>
            <td>${car.modelName}<br><span class="a-id">(${car.id})</span></td>
            <td>${car.price}</td>
            <td>${car.horsepower}</td>
            <td>${car.weight}</td>
            <td>${car.speed}</td>
            <td><img src="${car.picture}" alt="${car.modelName}" style="width: 100px; height: auto;"></td>
            <td class="actions">
                <button class="edit-btn"><i class="fas fa-edit"></i> Edit</button>
                <button class="delete-btn"><i class="fas fa-trash"></i> Delete</button>
            </td>`;
        row.setAttribute('data-id', car.id);
        tableBody.appendChild(row);

        // Add event listeners for edit and delete buttons
        row.querySelector('.edit-btn').addEventListener('click', () => openEditCarModal(car));
        row.querySelector('.delete-btn').addEventListener('click', async () => {
            let numberOfConfigsUsingThisCar = await request('GET', `/api/config/all?car=${car.id}`);
            if (numberOfConfigsUsingThisCar instanceof Error) {
                handleError(numberOfConfigsUsingThisCar, 'Failed to load configs using this car', true);
                return;
            }

            if (await confirmAction('Are you sure you want to delete this car?<br>Careful! ' + numberOfConfigsUsingThisCar.length + ' of Config(s) are using this Car. If you delete this Car, you will automatically delete the config too!', 'I Understand the Consequences', 'Cancel')) {
                if (await confirmAction('Are you sure you want to delete this car?', 'Delete Car', 'Nevermind')) {
                    let response = await request('DELETE', `/api/car/${car.id}`);
                    if (!(response instanceof Error)) {
                        notifyUser('Car deleted successfully.');
                        await loadCarTable(currentCarPage);
                    }
                }
            }
        });
    });

    updateCarPageControls(page, allCars.totalPages);
}

function updateCarPageControls(page, totalPages) {
    let paginationContainer = document.querySelector('#car-pagination-controls');

    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'car-pagination-controls';
        paginationContainer.classList.add('pagination-controls');
        paginationContainer.style.display = 'flex';
        paginationContainer.style.justifyContent = 'center';
        paginationContainer.style.marginTop = '10px';
        document.querySelector('#car-list').appendChild(paginationContainer);
    }

    paginationContainer.innerHTML = ''; // Clear existing controls

    const prevButton = document.createElement('button');
    prevButton.innerHTML = '<i class="fas fa-angle-double-left"></i> Previous';
    prevButton.disabled = page <= 1; // Disable if on the first page or invalid page
    prevButton.addEventListener('click', async () => {
        if (page > 1) {
            currentCarPage--;
            await loadCarTable(currentCarPage);
        }
    });

    const nextButton = document.createElement('button');
    nextButton.innerHTML = 'Next <i class="fas fa-angle-double-right"></i>';
    nextButton.disabled = page >= totalPages || totalPages === 0;
    nextButton.addEventListener('click', async () => {
        if (page < totalPages) {
            currentCarPage++;
            await loadCarTable(currentCarPage);
        }
    });

    paginationContainer.appendChild(prevButton);
    paginationContainer.appendChild(nextButton);
}

function openEditCarModal(car) {
    const modal = document.querySelector('#car-modal');
    modal.style.display = 'block';
    document.querySelector('#car-modal-title').innerText = car.id ? 'Edit Car' : 'Add New Car';

    document.querySelector('#car-id').value = car.id || '';
    document.querySelector('#car-name').value = car.modelName || '';
    document.querySelector('#car-price').value = car.price || '';
    document.querySelector('#car-horsepower').value = car.horsepower || '';
    document.querySelector('#car-weight').value = car.weight || '';
    document.querySelector('#car-speed').value = car.speed || '';
    document.querySelector('#car-picture').value = car.picture || '';
}

async function saveCar() {
    let check = await fetch(document.querySelector('#car-picture').value);
    if (check.status !== 200) {
        handleError(new Error('Invalid image URL'), 'The image URL is invalid. Please provide a valid URL.', false);
        return;
    }

    const price = parseFloat(document.querySelector('#car-price').value);
    const horsepower = parseInt(document.querySelector('#car-horsepower').value);
    const weight = parseInt(document.querySelector('#car-weight').value);
    const speed = parseInt(document.querySelector('#car-speed').value);

    if (price < 1 || price > 1200000) {
        handleError(new Error('Invalid price'), 'Price must be between 1 and 1,200,000.', false);
        return;
    }
    if (horsepower < 1 || horsepower > 1000) {
        handleError(new Error('Invalid horsepower'), 'Horsepower must be between 1 and 1,000.', false);
        return;
    }
    if (weight < 1 || weight > 1660) {
        handleError(new Error('Invalid weight'), 'Weight must be between 1 and 1,660.', false);
        return;
    }
    if (speed < 1 || speed > 400) {
        handleError(new Error('Invalid speed'), 'Speed must be between 1 and 400.', false);
        return;
    }

    // check if any fields are empty
    if (!document.querySelector('#car-name').value || !document.querySelector('#car-price').value || !document.querySelector('#car-horsepower').value || !document.querySelector('#car-weight').value || !document.querySelector('#car-speed').value) {
        handleError(new Error('Empty fields'), 'Please fill in all fields.', false);
        return;
    }

    if (await confirmAction('Are you sure you want to save this car?', 'Save Car', 'Cancel') === false) {
        return;
    }

    const id = document.querySelector('#car-id').value;
    const carData = {
        modelName: document.querySelector('#car-name').value,
        price,
        horsepower,
        weight,
        speed,
        picture: document.querySelector('#car-picture').value
    };

    let response;
    if (id) {
        response = await request('PUT', `/api/car/${id}`, carData);
    } else {
        response = await request('POST', '/api/car', carData);
    }

    if (!(response instanceof Error)) {
        notifyUser(id ? 'Car updated successfully.' : 'Car created successfully.');
        closeCarModal();
        await loadCarTable(currentCarPage);
    } else {
        handleError(response, 'Failed to save car', true);
    }
}

function closeCarModal() {
    const modal = document.querySelector('#car-modal');
    document.querySelector('#car-id').value = '';
    modal.style.display = 'none';
}

// endregion: End of car management functions

// Region: Tuningparts management functions
async function loadTuningpartsTable(page = 1) {
    if (page <= 0) page = 1; // Prevent invalid page numbers

    let allTuningparts = await request('GET', `/api/tuningpart/all?page=${page}&limit=${tuningpartsPerPage}`);
    const tableBody = document.querySelector('#tuningpart-table tbody');
    tableBody.innerHTML = ''; // Clear existing rows

    if (allTuningparts instanceof Error || allTuningparts.list.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="9">No tuningparts found.</td></tr>';
        return;
    }

    allTuningparts.list.forEach(part => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" class="tuningpart-select"></td>
            <td>${part.name}</td>
            <td>${part.priceBonus}</td>
            <td>${part.horsepowerBonus}</td>
            <td>${part.weightBonus}</td>
            <td>${part.speedBonus}</td>
            <td><img src="${part.picture}" alt="${part.name}" style="width: 50px; height: auto;"></td>
            <td>${part.category.name}</td>
            <td>
                <button class="edit-btn"><i class="fas fa-file-alt"></i> Edit</button>
                <button class="delete-btn" onclick="deleteTuningpart('${part.id}')"><i class="fas fa-trash"></i> Delete</button>
            </td>
        `;
        row.setAttribute('data-id', part.id);
        row.querySelector('.edit-btn').addEventListener('click', async () => {
            let configId = row.getAttribute('data-id');
            let newWindow = window.open(`/pages/tuningpart/edit?id=${configId}&onSave=return`, '_blank');
            let interval = setInterval(() => {
                if (newWindow.closed) {
                    clearInterval(interval);
                    loadConfigTable(currentTuningpartPage);
                }
            }, 1000);
        });
        tableBody.appendChild(row);
    });

    updateTuningpartPageControls(page, allTuningparts.totalPages);
}

function updateTuningpartPageControls(page, totalPages) {
    let paginationContainer = document.querySelector('#tuningpart-pagination-controls');

    if (!paginationContainer) {
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'tuningpart-pagination-controls';
        paginationContainer.classList.add('pagination-controls');
        document.querySelector('#tuningpart-list').appendChild(paginationContainer);
    }

    paginationContainer.innerHTML = ''; // Clear existing controls

    const prevButton = document.createElement('button');
    prevButton.innerHTML = '<i class="fas fa-angle-double-left"></i> Previous';
    prevButton.disabled = page <= 1; // Disable if on the first page
    prevButton.addEventListener('click', async () => {
        currentTuningpartPage--;
        await loadTuningpartsTable(currentTuningpartPage);
    });

    const nextButton = document.createElement('button');
    nextButton.innerHTML = 'Next <i class="fas fa-angle-double-right"></i>';
    nextButton.disabled = page >= totalPages || totalPages === 0; // Disable if on the last page or no pages exist
    nextButton.addEventListener('click', async () => {
        currentTuningpartPage++;
        await loadTuningpartsTable(currentTuningpartPage);
    });

    paginationContainer.appendChild(prevButton);
    paginationContainer.appendChild(nextButton);
}

async function deleteTuningpart(id) {
    try {
        if (!(await confirmAction('Are you sure you want to delete this tuning part?<br>This action is irreversible and will delete ALL associated configurations as well.', 'Final Warning: Delete Tuningpart', 'Cancel'))) {
            return;
        }
        if (!(await confirmAction('This is a disastrous action! Deleting this tuning part will permanently remove it and its associated configurations. Proceed with extreme caution.', 'Confirm Deletion', 'Cancel'))) {
            return;
        }
        const response = await request('DELETE', `/api/tuningpart/${id}`);
        if (!(response instanceof Error)) {
            notifyUser('Tuningpart deleted successfully.');
            await loadTuningpartsTable(currentTuningpartPage);
        } else {
            throw response;
        }
    } catch (error) {
        handleError(error, 'Failed to delete tuning part.', true);
    }
}

async function loadCategoryTable(page = 1) {
    const response = await request('GET', `${categoryEndpoint}all?page=${page}&limit=${categoriesPerPage}`);
    categoryTableBody.innerHTML = ''; // Clear existing rows

    if (response instanceof Error || response.list.length === 0) {
        categoryTableBody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No categories found</td></tr>';
        updateCategoryPageControls(page, 1);
        return;
    }

    response.list.forEach(category => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" data-id="${category.id}"></td>
            <td>${category.name}</td>
            <td><img src="${category.picture}" alt="${category.name}" style="width: 80px; height: auto;"></td>
            <td>
                <button class="edit-btn"><i class="fas fa-file-alt"></i> Edit</button>
                <button class="delete-btn"><i class="fas fa-trash"></i> Delete</button>
            </td>
        `;
        categoryTableBody.appendChild(row);

        // Add event listeners for edit and delete buttons
        row.querySelector('.edit-btn').addEventListener('click', () => openEditCategoryModal(category));
        row.querySelector('.delete-btn').addEventListener('click', async () => {
            if (await confirmAction('Are you sure you want to delete this category?', 'Delete', 'Cancel')) {
                await deleteCategory(category.id);
                await loadCategoryTable(currentCategoryPage);
            }
        });
    });

    updateCategoryPageControls(page, response.totalPages);
}

function openEditCategoryModal(category = null) {
    categoryModal.style.display = 'block';
    if (category) {
        categoryIdInput.value = category.id;
        categoryNameInput.value = category.name;
        document.querySelector('#category-picture').value = category.picture;
        document.querySelector('#category-modal-title').innerText = 'Edit Category';
    } else {
        let picture = document.querySelector('#category-picture');
        categoryIdInput.disabled = true;
        categoryNameInput.disabled = true;
        picture.disabled = true;
        document.querySelector('#category-modal-title').innerText = 'New Category';
        saveCategoryButton.disabled = true;
        notifyUser('This feature is disabled, due to the fact that you cannot add new kind of categories to configs. This might be added in the future.');
    }
}

function closeCategoryModal() {
    // enable the inputs
    categoryIdInput.disabled = false;
    categoryNameInput.disabled = false;
    document.querySelector('#category-picture').disabled = false;
    saveCategoryButton.disabled = false;
    categoryModal.style.display = 'none';
    categoryIdInput.value = '';
    categoryNameInput.value = '';
}

async function saveCategory(e) {
    e.preventDefault();
    const id = categoryIdInput.value;
    const name = categoryNameInput.value;
    const picture = document.querySelector('#category-picture').value;

    if (!name) {
        handleError(new Error('Category name is required'), 'Please provide a category name.', false);
        return;
    }
    if (await fetch(picture).then(res => res.status !== 200)) {
        handleError(new Error('Invalid image URL'), 'The image URL is invalid. Please provide a valid URL.', false);
        return;
    }

    const categoryData = {name, picture};
    let response;
    if (id) {
        response = await request('PUT', `${categoryEndpoint}${id}`, categoryData);
    } else {
        response = await request('POST', categoryEndpoint, categoryData);
    }

    if (!(response instanceof Error)) {
        notifyUser(id ? 'Category updated successfully.' : 'Category created successfully.');
        closeCategoryModal();
        await loadCategoryTable(currentCategoryPage);
    } else {
        handleError(response, 'Failed to save category.', true);
    }
}

async function deleteCategory(id) {
    const response = await request('DELETE', `${categoryEndpoint}${id}`);
    if (!(response instanceof Error)) {
        notifyUser('Category deleted successfully.');
        await loadCategoryTable(currentCategoryPage);
    } else {
        handleError(response, 'Failed to delete category.', true);
    }
}

function updateCategoryPageControls(page, totalPages) {
    categoryPrevPageButton.disabled = page <= 1;
    categoryNextPageButton.disabled = page >= totalPages;
}

// Main Function
document.addEventListener('DOMContentLoaded', async () => {
    await loadUserTable(currentUserPage);
    document.querySelector('#number-of-users-per-page').innerText = 'Number of users per page: ' + usersPerPage;
    let userData = await request('GET', '/auth/api/User/all');
    if (userData instanceof Error) {
        handleError(userData , 'Failed to load users', true);
    } else {
        document.querySelector('#number-of-users').innerText = 'Number of users in the whole system: ' + userData.length;
    }
    const userBulkActions = document.createElement('div');
    userBulkActions.classList.add('bulk-actions');
    userBulkActions.innerHTML = `
            <button id="bulk-user-delete-btn">
                <i class="fas fa-trash"></i> Delete Selected
            </button>`;
    document.querySelector('#user-table').appendChild(userBulkActions);
    document.querySelector('#bulk-user-delete-btn').addEventListener('click', async () => {
        if (document.querySelectorAll('.user-select:checked').length === 0) {
            handleError(new Error('No users selected'), 'Please select at least one user to delete', false);
            return;
        }
        if (!(await confirmAction('Are you sure you want to delete the selected users?', 'Delete Users', 'Nevermind'))) {
            return;
        }
        const selectedUsers = document.querySelectorAll('.user-select:checked');
        let hasErrors = false;
        for (const checkbox of selectedUsers) {
            const row = checkbox.closest('tr');
            const userId = row.getAttribute('data-id');
            let response = await request('DELETE', `/auth/api/user/${userId}`);
            if (!(response instanceof Error)) {
                row.remove();
            } else {
                handleError(response, 'Failed to delete user', true);
                hasErrors = true;
            }
        }
        if (!hasErrors) {
            notifyUser('Selected users deleted successfully');
        }
    });


    await loadConfigTable(currentConfigPage);
    document.querySelector('#number-of-configs-per-page').innerText = 'Number of configs per page: ' + configsPerPage;
    let configData = await request('GET', '/api/config/all');
    if (configData instanceof Error) {
        handleError(configData , 'Failed to load configs', true);
    } else {
        document.querySelector('#number-of-configs').innerText = 'Number of configs in the whole system: ' + configData.length;
    }
    const configBulkActions = document.createElement('div');
    configBulkActions.classList.add('bulk-actions');
    configBulkActions.innerHTML = `
            <button id="bulk-config-delete-btn">
                <i class="fas fa-trash"></i> Delete Selected
            </button>`;
    document.querySelector('#config-table').appendChild(configBulkActions);
    document.querySelector('#bulk-config-delete-btn').addEventListener('click', async () => {
        if (document.querySelectorAll('.config-select:checked').length === 0) {
            handleError(new Error('No configs selected'), 'Please select at least one config to delete', false);
            return;
        }
        if (!(await confirmAction('Are you sure you want to delete the selected configs?', 'Delete Configs', 'Nevermind'))) {
            return;
        }
        const selectedConfigs = document.querySelectorAll('.config-select:checked');
        let hasErrors = false;
        for (const checkbox of selectedConfigs) {
            const row = checkbox.closest('tr');
            const configId = row.getAttribute('data-id');
            let response = await request('DELETE', `/api/config/${configId}`);
            if (!(response instanceof Error)) {
                row.remove();
            } else {
                handleError(response, 'Failed to delete config', true);
                hasErrors = true;
            }
        }
        if (!hasErrors) {
            notifyUser('Selected configs deleted successfully');
        }
    });

    await loadCarTable(currentCarPage);
    document.querySelector('#number-of-cars-per-page').innerText = 'Number of cars per page: ' + carsPerPage;
    let carData = await request('GET', '/api/car/all');
    if (carData instanceof Error) {
        handleError(carData , 'Failed to load cars', true);
    } else {
        document.querySelector('#number-of-cars').innerText = 'Number of cars in the whole system: ' + carData.length;
    }
    const carBulkActions = document.createElement('div');
    carBulkActions.classList.add('bulk-actions');
    carBulkActions.innerHTML = `
            <button id="bulk-car-delete-btn">
                <i class="fas fa-trash"></i> Delete Selected
            </button>`;
    document.querySelector('#car-table').appendChild(carBulkActions);
    document.querySelector('#bulk-car-delete-btn').addEventListener('click', async () => {
        if (document.querySelectorAll('.car-select:checked').length === 0) {
            handleError(new Error('No cars selected'), 'Please select at least one car to delete', false);
            return;
        }
        if (!(await confirmAction('Are you absolutely sure you want to delete the selected cars? This action is irreversible and will delete ALL associated configurations as well.', 'Final Warning: Delete Cars', 'Cancel'))) {
            return;
        }
        if (!(await confirmAction('This is a disastrous action! Deleting these cars will permanently remove them and their associated configurations. Proceed with extreme caution.', 'Confirm Deletion', 'Cancel'))) {
            return;
        }
        const selectedCars = document.querySelectorAll('.car-select:checked');
        let hasErrors = false;
        for (const checkbox of selectedCars) {
            const row = checkbox.closest('tr');
            const carId = row.getAttribute('data-id');
            let response = await request('DELETE', `/api/car/${carId}`);
            if (!(response instanceof Error)) {
                row.remove();
            } else {
                handleError(response, 'Failed to delete car', true);
                hasErrors = true;
            }
        }
        if (!hasErrors) {
            notifyUser('Selected cars deleted successfully');
        }
    })
    document.querySelector('#add-car').addEventListener('click', openEditCarModal)
    document.querySelector('#save-car-btn').addEventListener('click', async (e) => {
        e.preventDefault();
        await saveCar();
    });
    document.querySelector('#close-car-modal').addEventListener('click', closeCarModal);

    await loadTuningpartsTable(currentTuningpartPage);
    document.querySelector('#number-of-tuningparts-per-page').innerText = 'Number of tuningparts per page: ' + tuningpartsPerPage;
    let tuningpartData = await request('GET', '/api/tuningpart/all');
    if (tuningpartData instanceof Error) {
        handleError(tuningpartData , 'Failed to load tuningparts', true);
    } else {
        document.querySelector('#number-of-tuningparts').innerText = 'Number of tuningparts in the whole system: ' + tuningpartData.length;
    }
    const tuningpartBulkActions = document.createElement('div');
    tuningpartBulkActions.classList.add('bulk-actions');
    tuningpartBulkActions.innerHTML = `
            <button id="bulk-tuningpart-delete-btn">
                <i class="fas fa-trash"></i> Delete Selected
            </button>`;
    document.querySelector('#tuningpart-table').appendChild(tuningpartBulkActions);
    document.querySelector('#bulk-tuningpart-delete-btn').addEventListener('click', async () => {
        if (document.querySelectorAll('.tuningpart-select:checked').length === 0) {
            handleError(new Error('No tuningparts selected'), 'Please select at least one tuning part to delete', false);
            return;
        }
        if (!(await confirmAction('Are you sure you want to delete the selected tuningparts?<br>This action is irreversible and will delete ALL associated configurations as well.', 'Final Warning: Delete Tuningparts', 'Cancel'))) {
            return;
        }
        if (!(await confirmAction('This is a disastrous action! Deleting these tuningparts will permanently remove them and their associated configurations. Proceed with extreme caution.', 'Confirm Deletion', 'Cancel'))) {
            return;
        }
        const selectedTuningparts = document.querySelectorAll('.tuningpart-select:checked');
        let hasErrors = false;
        for (const checkbox of selectedTuningparts) {
            const row = checkbox.closest('tr');
            const tuningpartId = row.getAttribute('data-id');
            let response = await request('DELETE', `/api/tuningpart/${tuningpartId}`);
            if (!(response instanceof Error)) {
                row.remove();
            } else {
                handleError(response, 'Failed to delete tuning part', true);
                hasErrors = true;
            }
        }
        if (!hasErrors) {
            notifyUser('Selected tuningparts deleted successfully');
        }
    });
    document.querySelector('#add-tuningpart').addEventListener('click', () => {
        let newWindow = window.open('/pages/tuningpart/edit/?onSave=return', '_blank');
        let interval = setInterval(() => {
            if (newWindow.closed) {
                clearInterval(interval);
                loadTuningpartsTable(currentTuningpartPage);
            }
        }, 1000);
    });

    await loadCategoryTable(currentCategoryPage);
    addCategoryButton.addEventListener('click', () => {
        notifyUser('This feature is disabled, due to the fact that you cannot add new kind of categories to configs. This might be added in the future.');
    });
    saveCategoryButton.addEventListener('click', saveCategory);
    closeCategoryModalButton.addEventListener('click', (e) => {
        e.preventDefault();
        closeCategoryModal();
    });
    document.querySelector('#number-of-categories-per-page').innerText = 'Number of categories per page: ' + categoriesPerPage;
    let categoryData = await request('GET', '/api/category/all');
    if (categoryData instanceof Error) {
        handleError(categoryData , 'Failed to load categories', true);
    } else {
        document.querySelector('#number-of-categories').innerText = 'Number of categories in the whole system: ' + categoryData.length;
    }
    const categoryBulkActions = document.createElement('div');
    categoryBulkActions.classList.add('bulk-actions');
    categoryBulkActions.innerHTML = `
        <button id="bulk-category-delete-btn">
            <i class="fas fa-trash"></i> Delete Selected
            </button>`;
    document.querySelector('#category-table').appendChild(categoryBulkActions);
    document.querySelector('#bulk-category-delete-btn').addEventListener('click', async () => {
        if (document.querySelectorAll('.category-select:checked').length === 0) {
            handleError(new Error('No categories selected'), 'Please select at least one category to delete', false);
            return;
        }
        if (!(await confirmAction('Are you sure you want to delete the selected categories?<br>Deleting a category will also delete all associated Tuningparts and with it ALL configurations as well.', 'Final Warning: Delete Categories', 'Cancel'))) {
            return;
        }
        if (!(await confirmAction('This is a disastrous action! Deleting these categories will permanently remove them and their associated Tuningparts and configurations. Proceed with extreme caution.', 'Confirm Deletion', 'Cancel'))) {
            return;
        }
        const selectedCategories = document.querySelectorAll('.category-select:checked');
        let hasErrors = false;
        for (const checkbox of selectedCategories) {
            const row = checkbox.closest('tr');
            const categoryId = row.getAttribute('data-id');
            let response = await request('DELETE', `${categoryEndpoint}${categoryId}`);
            if (!(response instanceof Error)) {
                row.remove();
            } else {
                handleError(response, 'Failed to delete category', true);
                hasErrors = true;
            }
        }
        if (!hasErrors) {
            notifyUser('Selected categories deleted successfully');
        }
    });

    categoryPrevPageButton.addEventListener('click', async () => {
        if (currentCategoryPage > 1) {
            currentCategoryPage--;
            await loadCategoryTable(currentCategoryPage);
        }
    });

    categoryNextPageButton.addEventListener('click', async () => {
        currentCategoryPage++;
        await loadCategoryTable(currentCategoryPage);
    });
});
