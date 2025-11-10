'use strict';

/*
# about.js

Purpose:
- Logic of the about page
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