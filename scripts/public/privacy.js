'use strict';

/*
# privacy.js

Purpose:
- Logic of the privacy page
*/

document.addEventListener('DOMContentLoaded', async () => {
    if (await checkToken(null, null)) {
        document.querySelector('#header-button').innerText = 'Return Back';
        document.querySelector('#header-button').removeEventListener('click', () => {
        });
        document.querySelector('#header-button').addEventListener('click', () => {
            history.back();
        });
    }
})