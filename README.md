# fit-animal-adoption

Project for the SD-TA-012 assignment.

A local animal charity currently handles adoptions on paper, with forms going back and forth by email, phone and post. The plan is to build a simple website that lets people view the animals and apply for adoption online instead.

## Plan (rough)
Page listing the animals available for adoption
Online version of the charity's adoption form
Accounts for adopters and for staff
Somewhere for staff to add animals and go through applications

Still working through the requirements, so this will probably change.

## Tech (so far)

Going to keep it simple:

HTML, CSS and plain JavaScript
Firebase for login, database and hosting

## Folders

index.html is the home page, login.html and register.html are the account pages. css/ has the styles and js/ has the scripts, one small module per job:

- firebase.js sets up Firebase and exports auth, db and storage
- auth.js has the AuthService class (register, log in, log out, role lookup)
- form.js has the small helpers that show form errors
- login.js and register.js handle the two account forms
- layout.js draws the header and footer shared by every page
- app.js is the entry point each page loads

firestore.rules holds the Firestore security rules, published from the Firebase console.

## Running it

The scripts are ES modules, so the site has to be served (Live Server in VS Code or `python -m http.server`), it won't load from a file path.

The Firebase web app config lives in js/firebase.js. Email and password sign-in has to be switched on in the Firebase console, and the rules from firestore.rules published.

Staff accounts are made by hand: add the user under Authentication, then add a document in the users collection with the same ID and role set to "staff". Everyone who registers on the site is an adopter.

## Status

Page layout, Firebase set-up and the register and log in pages are in so far.
