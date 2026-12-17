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

index.html is the home page, login.html and register.html are the account pages, animal.html shows one animal, apply.html is the adoption form, my-applications.html lists an adopter's applications, manage-applications.html and review-application.html are where staff go through the applications, and manage-animals.html and animal-form.html are the staff pages for adding, editing and deleting animals. css/ has the styles, img/ has the logo and the home page picture, fonts/ has the Montserrat font and js/ has the scripts, one small module per job:

- firebase.js sets up Firebase and exports auth, db and storage
- auth.js has the AuthService class (register, log in, log out, role lookup)
- animals.js has the AnimalService class (list, add, edit and delete animals, with up to 5 photos each, the first one being the cover)
- carousel.js builds the photo slider used on the animal cards
- lightbox.js opens a photo full screen with the same left and right arrows
- applications.js has the ApplicationService class (send an application with its documents, list applications, set a status, keep the document requests, add extra documents)
- apply.js, animal.js and my-applications.js handle the adopter pages
- manage-applications.js and review-application.js handle the staff review pages
- validate.js, format.js and redirect.js hold small shared helpers
- confirm.js has the yes/no pop-up used before something is thrown away
- home.js shows the animal cards on the home page and filters them by type, breed and age
- manage-animals.js lists every animal for staff, with edit and delete
- animal-form.js handles the staff form for adding and editing an animal
- form.js has the small helpers that show form errors
- table.js labels the table cells so the rows can stack on small screens
- decision-card.js builds the accepted and rejected cards on the adopter's page, confetti.js drops confetti inside any box it's given
- login.js and register.js handle the two account forms
- layout.js draws the header and footer shared by every page
- app.js is the entry point each page loads

firestore.rules and storage.rules hold the security rules, published from the Firebase console.

## Running it

The scripts are ES modules, so the site has to be served (Live Server in VS Code or `python -m http.server`), it won't load from a file path.

The Firebase web app config lives in js/firebase.js. Email and password sign-in has to be switched on in the Firebase console, and the rules from firestore.rules and storage.rules published (Firestore Database and Storage both have a Rules tab).

Staff accounts are made by hand: add the user under Authentication, then add a document in the users collection with the same ID and role set to "staff". Everyone who registers on the site is an adopter.

The live site is on Firebase Hosting at https://fit-animal-adoption.web.app. firebase.json serves the project folder and leaves out the rules files, README and .git. To publish changes run `firebase deploy --only hosting` (needs the Firebase CLI and a login).

## Status

Page layout, Firebase set-up, the register and log in pages, the animal list and staff add, edit and delete for animals, the adoption form with document upload and the staff review of applications are in so far. Each request for more documents is kept in a list under the application, so staff can see how many were made and can edit or cancel one that is still open. Once an application is accepted or rejected the status buttons are replaced by Reopen application, plus Reject and free the animal for an accepted one, which puts the animal back on the website. Staff can write a message to the adopter when they accept or reject, and the adopter sees it on a card with the decision date and time. When an adopter sends documents that staff asked for, the application shows a New documents badge in the staff list until a staff member opens it.
