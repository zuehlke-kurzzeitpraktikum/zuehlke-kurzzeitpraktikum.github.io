'use strict';
/*
# Index.js

Purpose:
- This file shall be loaded on all pages of the website.
- This file shall contain all the common scripts that are required on all pages.
*/

//Constants:
const logoutButton = document.querySelector('#sidebar-logout');

//Functions:
function redirectToSite(site) {
    location.href = site;
    return true;
}

function addEventToHeaderButton(isLoggedIn) {
    let headerButton = document.querySelector('#header-button');
    let aElementHeaderLeft = document.querySelector('header .left a');
    if (headerButton === null || aElementHeaderLeft === null) {
        handleError(Error("Did not find Buttons!"), 'Please reload the page', true);
    }

    if (isLoggedIn) {
        if (localStorage.getItem('role').toLowerCase() === 'administrator') {
            headerButton.innerHTML = 'Admin Dashboard';
            headerButton.addEventListener('click', () => {
                redirectToSite('/pages/admin/dashboard')
            })
            aElementHeaderLeft.attributes.href.value = '/pages/admin/dashboard';
            return;
        }
        headerButton.innerHTML = 'Dashboard';
        headerButton.addEventListener('click', () => {
            redirectToSite('/pages/dashboard')
        })
        aElementHeaderLeft.attributes.href.value = '/pages/dashboard';
    } else {
        headerButton.innerHTML = 'Login';
        headerButton.addEventListener('click', () => redirectToSite('/auth/login'));
    }
}

async function verifyToken(token) {
    try {
        const response = await fetch('/auth/api/token', {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            cache: 'no-cache',
            method: 'POST',
        });
        if (response.status === 200) {
            const data = await response.json();
            localStorage.setItem('role', data.role)
            localStorage.setItem('uid', data.userId)
            return true;
        }

    } catch (error) {
        console.error('Error:', error);
        return false;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('username');
    localStorage.removeItem('UserId');
    redirectToSite('/');
}

//Note to self: call this function on every non-public site under 'Non Document dependent function calls:' (all the way at the top)
async function checkToken(doWhatIfLoggedIn, doWhatIfNotLoggedIn) {
    let token = localStorage.getItem('token');
    if (token === null) {
        switch (doWhatIfNotLoggedIn) {
            case 'redirectToLogin':
                handleInvalidToken('redirectToLogin');
                break;
            default:
                return false;
        }
    } else {
        let verified = await verifyToken(token);
        if (verified) {
            addEventToHeaderButton(true)
            switch (doWhatIfLoggedIn) {
                case 'redirectToDashboard':
                    redirectToSite('/pages/dashboard');
                    break;
                default:
                    return true;
            }
        } else {
            switch (doWhatIfNotLoggedIn) {
                case 'redirectToLogin':
                    handleInvalidToken('redirectToLogin');
                    break;
                default:
                    return false;
            }
        }
    }
}

function handleInvalidToken(doWhat) {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('UserId');
    localStorage.removeItem('userName');
    switch (doWhat) {
        case 'redirectToLogin':
            redirectToSite('/auth/login');
            break;
        default:
            return false;
    }
}

async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

//Note to self: Returns data from the server or false if an error occurred client side
async function request(method, url, body) {
    let token = localStorage.getItem('token');
    let headers;
    let init;
    if (token === null) {
        headers = {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
        };
    } else {
        headers = {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
    }

    if (body) {
        let jsonBody = JSON.stringify(body);
        init = {
            headers,
            cache: 'no-cache',
            method: method,
            body: jsonBody
        }
    } else {
        init = {
            headers,
            cache: 'no-cache',
            method: method
        }
    }

    try {
        const response = await fetch(url, init);
        let data;
        try {
            data = await response.json();
        } catch (e) {
        }
        if (response.status !== 200) {
            let backendMessage;
            try {
                backendMessage = data.message;
            } catch (e) {
            }
            if (backendMessage !== undefined) {
                return new Error(data.message);
            } else {
                return new Error('Strange response from server 🤨');
            }
        } else {
            if (data !== undefined) {
                return data;
            }
            return true;
        }
    } catch (error) {
        handleError(error, 'Strange response from server 🤨', true);
        return false;
    }
}

function handleError(err, msg, defaultTxt) {
    console.error(err);
    let element = document.createElement('div');
    if (element) {
        element.classList.add('errorArea');
        if (msg && defaultTxt) {
            element.innerHTML = 'Whoops we ran into an Error😿<br><span style="font-size: small">' + msg + '</span>';
        } else if (msg && !defaultTxt) {
            element.innerHTML = msg;
        } else {
            element.innerText = 'Whoops we ran into an Error😿. Try again later';
        }
        element.style.display = 'flex';
        element.style.flexDirection = 'column';
        element.style.alignItems = 'center';
        element.style.textAlign = 'center';
        element.innerHTML += '<br><div style="font-size: xx-small; text-align: center; width: 100%">Click Me :]</div>';

        document.body.appendChild(element);

        element.addEventListener('click', () => {
            element.classList.add('pushUp');
            setTimeout(() => {
                element.remove();
            }, 500);
        });

        setTimeout(() => {
            element.classList.add('pushUp');
            setTimeout(() => {
                element.remove();
            }, 500);
        }, 6500);

    } else {
        console.error('Failed to create error element');
    }
}

function notifyUser(msg) {
    let element = document.createElement('div');
    if (element) {
        element.classList.add('notificationArea');
        element.style.animation = 'dropDown 0.8s ease-out'; // Add the dropDown animation
        element.innerText = msg;
        element.style.display = 'flex';
        element.style.flexDirection = 'column';
        element.style.alignItems = 'center';
        element.innerHTML += '<br><div style="font-size: xx-small; text-align: center; width: 100%">Click Me</div>';

        document.body.appendChild(element);

        element.addEventListener('click', () => {
            element.classList.add('pushUp');
            element.style.animation = 'pushUp 0.8s ease-out'; // Add the pushUp animation
            setTimeout(() => {
                element.remove();
            }, 800);
        });

        setTimeout(() => {
            element.classList.add('pushUp');
            element.style.animation = 'pushUp 0.8s ease-out'; // Add the pushUp animation
            setTimeout(() => {
                element.remove();
            }, 800);
        }, 5500);

    } else {
        console.error('Failed to create notification element');
    }
}

let activeConfirmationResolve = null; // Track the active resolve function

function confirmAction(msg, actionTrue, actionFalse) {
    // If there's an existing confirmation, resolve its promise with false
    if (activeConfirmationResolve) {
        activeConfirmationResolve(false);
        activeConfirmationResolve = null; // Clear the reference
    }

    // Check if there is already an outstanding confirmation in the DOM
    let existingConfirmation = document.querySelector('.confirmationArea');
    if (existingConfirmation) {
        existingConfirmation.classList.add('pushUp');
        existingConfirmation.style.animation = 'pushUp 0.8s ease-out';
        setTimeout(() => {
            existingConfirmation.remove();
        }, 800);
    }

    return new Promise((resolve) => {
        activeConfirmationResolve = resolve; // Store the current resolve function

        let element = document.createElement('div');
        if (element) {
            element.classList.add('confirmationArea');
            element.style.animation = 'dropDown 0.8s ease-out';
            element.innerHTML = "<strong>" + msg + "</strong>";
            element.style.display = 'flex';
            element.style.flexDirection = 'column';
            element.style.alignItems = 'center';
            element.innerHTML += `
                <div style="width: 100%" class="flex-center">
                    <button id="actionTrue" style="background-color: #5cb85c;margin-top: 10px">${actionTrue}</button>
                    <button id="actionFalse" style="background-color: #d9534f;margin-top: 10px">${actionFalse}</button>
                </div>`;

            document.body.appendChild(element);

            document.querySelector('#actionTrue').addEventListener('click', () => {
                element.classList.add('pushUp');
                element.style.animation = 'pushUp 0.8s ease-out';
                setTimeout(() => {
                    element.remove();
                    resolve(true);
                    activeConfirmationResolve = null; // Clear the reference
                }, 800);
            });

            document.querySelector('#actionFalse').addEventListener('click', () => {
                element.classList.add('pushUp');
                element.style.animation = 'pushUp 0.8s ease-out';
                setTimeout(() => {
                    element.remove();
                    resolve(false);
                    activeConfirmationResolve = null; // Clear the reference
                }, 800);
            });
        }
    });
}
function getURLParam(paramName) {
    const params = new URLSearchParams(window.location.search);
    if (params.get(paramName)) {
        return params.get(paramName);
    } else {
        return new Error("Requested parameter not found");
    }
}

function permissionRequired() {
    if (localStorage.getItem('role').toLowerCase() !== 'administrator') {
        handleError(new Error('Permission denied'), 'You do not have permission to access this page<br>You will be redirected back to wherever you came from.', false);
        setTimeout(() => {
            window.history.back();
        }, 3000);
    }
}

// Main Function
document.addEventListener('DOMContentLoaded', () => {
    addEventToHeaderButton();

    if (!(getURLParam('notify') instanceof Error)) {
        notifyUser(getURLParam('notify'));
        let url = new URL(window.location.href);
        url.searchParams.delete('notify');
        window.history.replaceState({}, document.title, url);
    }

    if (!(getURLParam('error') instanceof Error)) {
        handleError(new Error(getURLParam('error')), getURLParam('error'), false);
        let url = new URL(window.location.href);
        url.searchParams.delete('error');
        window.history.replaceState({}, document.title, url);
    }

    if (logoutButton) {
        logoutButton.addEventListener('click', async () => {
            let confirmation = confirmAction('Are you sure you want to log out?', 'Log out', 'Cancel');
            confirmation = await confirmation;
            if (confirmation) {
                logout();
            }
        });
    }
});