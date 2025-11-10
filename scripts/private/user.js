'use strict';

//Non Document dependent function calls:
//On every site with according action (redirectToLogin|redirectToDashboard|null)
checkToken(null, 'redirectToLogin').then().catch();
permissionRequired();

/*
# user.js

Purpose:
- JavaScript file for the user.html page
*/

//Constants:
let uid = getURLParam('id');
if (uid instanceof Error) {
    redirectToSite('/pages/dashboard');
}
let usernameElement = document.querySelector('#user-name-value');
let roleElement = document.querySelector('#user-role-value');
let confElement = document.querySelector('#user-confs-value');
let confsElement = document.querySelector('#user-confs-list');
let isAuthorized = localStorage.getItem('role') === 'admin';

//Functions:
function getUser(id) {
    let response = request('GET', `/auth/api/user/${id}`);
    if (!(response instanceof Error)) {
        return response;
    } else {
        redirectToSite('/pages/dashboard');
    }
}

function handleData(user) {

    if (user) {
        usernameElement.innerText = user.username;
        roleElement.innerText = user.role;

        if (user.role === "Administrator") {
            usernameElement.innerHTML += ' <span style="color: var(--primary-color); font-style: italic">(Official <i class="fas fa-crown"></i>)</span>';
        }
    } else {
        handleError(new Error('No data found'), 'No data found', true);
    }
}

async function getconf(uid) {
    let response = request('GET', `/api/conf/all?createdBy=${uid}`);
    response = await response;
    if (!(response instanceof Error)) {
        return response;
    } else {
        throw new Error('No data found');
    }
}

function handleconfs(confs) {
    confElement.innerText = confs.length;
    if (confs) {
        confs.forEach((conf) => {
            let confElement = document.createElement('article');
            let confHeader = document.createElement('div');
            let confTitle = document.createElement('h3');
            let confAuthorName = document.createElement('p');
            let confMeta = document.createElement('div');
            let confPriority = document.createElement('p');
            let confStatus = document.createElement('p');
            let confCreatedAt = document.createElement('p');
            let confDescription = document.createElement('p');
            let confGUID = conf.id;

            confTitle.innerText = conf.title;
            confAuthorName.innerText = `Author: ${conf.createdBy}`;
            confAuthorName.setAttribute('id', `${conf.userId}`);
            confCreatedAt.innerText = `Created At: ${new Date(conf.createdDate).toLocaleString()}`;
            confPriority.innerText = `Priority: ${conf.priority}`;
            switch (conf.priority.toLowerCase()) {
                case 'low':
                    confPriority.style.color = 'green';
                    confPriority.innerHTML = '<i class="fas fa-angle-double-down"></i> Low';
                    break;
                case 'medium':
                    confPriority.style.color = 'orange';
                    confPriority.innerHTML = '<i class="fas fa-angle-double-right"></i> Medium';
                    break;
                case 'high':
                    confPriority.style.color = 'red';
                    confPriority.innerHTML = '<i class="fas fa-angle-double-up"></i> High';
                    break;
                default:
                    confPriority.style.color = 'black';
                    confPriority.innerHTML = '<i class="fas fa-question"></i> Unknown';
            }
            confStatus.innerText = `Status: ${conf.status}`;
            switch (conf.status.toLowerCase()) {
                case 'open':
                    confStatus.style.color = 'green';
                    confStatus.innerHTML = '<i class="fas fa-play"></i> Status: Open';
                    break;
                case 'in-progress':
                    confStatus.style.color = 'orange';
                    confStatus.innerHTML = '<i class="fas fa-tasks"></i> Status: In Progress';
                    confCreatedAt.innerText = `Updated At: ${new Date(conf.updatedDate).toLocaleString()}`;
                    break;
                case 'closed':
                    confStatus.style.color = 'red';
                    confStatus.innerHTML = '<i class="fas fa-check-circle"></i> Status: Closed';
                    confCreatedAt.innerText = `Closed At: ${new Date(conf.resolvedDate).toLocaleString()}`;
                    break;
                default:
                    confStatus.style.color = 'black';
                    confStatus.innerHTML = '<i class="fas fa-question"></i> Unknown';
            }
            confDescription.innerText = conf.description;
            confAuthorName.classList.add('conf-author');
            confMeta.classList.add('conf-meta');
            confHeader.classList.add('conf-header');

            confHeader.appendChild(confTitle);
            confHeader.appendChild(confAuthorName);
            confMeta.appendChild(confPriority);
            confMeta.appendChild(confStatus);
            confMeta.appendChild(confCreatedAt);
            confElement.appendChild(confHeader);
            confElement.appendChild(confMeta);
            confElement.appendChild(confDescription);
            confElement.setAttribute('data-guid', confGUID);
            confElement.classList.add('conf');
            confsElement.appendChild(confElement);

            confElement.addEventListener('click', () => {
                redirectToSite(`/pages/conf?id=${confGUID}`);
            });
        });
    } else {
        handleError(new Error('No data found'), 'No data found', true);
    }
}

async function promoteUser() {
    let response = request('POST', `/auth/api/user/${uid}/promote`);
    response = await response;
    if (!(response instanceof Error)) {
        notifyUser('User promoted successfully');
        setTimeout(() => {
            location.reload();
        }, 3000);
    } else {
        handleError(response, 'Failed to promote user', true);
    }
}

async function deleteUser() {
    let response = request('DELETE', `/auth/api/user/${uid}`);
    response = await response;
    if (!(response instanceof Error)) {
        notifyUser('User deleted successfully');
        setTimeout(() => {
            redirectToSite('/pages/dashboard');
        }, 3000);
    } else {
        handleError(response, 'Failed to delete user', true);
    }

}

// Main Function
document.addEventListener('DOMContentLoaded', () => {
    getUser(uid).then((user) => {
        handleData(user);
    }).catch(() => {
        redirectToSite('/pages/dashboard');
    });

    getconf(uid).then((confs) => {
        handleconfs(confs);
    }).catch(() => {
        document.querySelector('#user-confs').remove();
        confElement.innerHTML = 'This User has no confs yet';
    });

    if (!isAuthorized) {
        document.querySelector('.right-sidebar').remove();
    } else {
        document.querySelector('#promote-user').addEventListener('click', async () => {
            let confirmPromotion = await confirmAction('Do you really want to promote this user to an admin?<br><span style="font-weight: bold; color: red;">This action cannot be undone!</span>', 'Yes Please!', 'No')
            if (confirmPromotion === true) {
                promoteUser().catch();
            } else {
                notifyUser('Promotion cancelled');
            }
        });

        document.querySelector('#delete-user').addEventListener('click', async () => {
            let confirmDeletion = await confirmAction('Do you really want to delete this user?<br><span style="font-weight: bold; color: red;">This action cannot be undone!</span>', 'Yes Please!', 'No')
            if (confirmDeletion === true) {
                deleteUser().catch();
            } else {
                notifyUser('Deletion cancelled');
            }
        });
    }
});
