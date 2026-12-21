// Moved verbatim from InfoMain.svelte (lines kept byte-identical, template literals included).
// A function, so each mount builds a fresh list as before.
export function qnaList() {
    return [{
        title: 'How do I show off my CYOA?',
        text: `1. Host it yourself on a free hosting service.

            <b>You have two options:</b>

            A. Download the Viewer from the link below. Then, open the <b>JSON</b> file of the project and the <b>app.XXXXXXX.js</b> file in a text editor such as Notepad. Copy all contents from your project and paste them into the space between /*! Delete ~ */ and /*! End */ in the js file.

            <b>OR</b>

            B. Download the Viewer from the link below. Get your project <b>JSON</b> file and make sure it is named <b>project.json</b>. Place this file next to the <b>index.html</b> file inside the Viewer folder.
            Note: This method will not work when running locally from your computer—it must be uploaded to a hosting service. However, once it's hosted, you can easily update your project by simply replacing the project file. This is the more convenient and scalable solution.

            <b>Next:</b>

            Create a user on Neocities or another free hosting service, move to the 'Edit your page' part of the site and upload the Viewer, anyone that enters the page will now see the CYOA.
            
            <a href="https://github.com/wahaha303/ICCPlus/releases/latest" target="_blank">ICC Plus Viewer</a>
            https://github.com/wahaha303/ICCPlus/releases/latest
        `
    }, {
        title: 'Can I use a single Viewer for multiple CYOAs?',
        text: `Place the <b>css</b>, <b>js</b> and <b>fonts</b> folders (excluding the loading.css file) in your desired directory.
        Then, open the <b>index.html</b> file and modify the path in <code>&lt;script src="./js/core.js"&gt;&lt;/script&gt;</code> to match the location of the <b>core.js</b> file.
        After that, each CYOA directory only needs to contain the <b>index.html</b>, <b>css/loading.css</b>, and <b>project.json</b> files.
        `
    }, {
        title: 'Can I create static Image CYOA\'s with this?',
        text: `Yes, you can!
                In the top menu of the Viewer Mode, you will see a button labeled "Download image". Click this button to start downloading the image of your project. The larger your project is, the longer it may take for the download to begin, and the bigger the resulting file will be.

                If your project is too large, it will be automatically split into multiple image files. If you see <i>\'_part\'</i> at the end of the downloading file names, please do not leave the page until all parts have finished downloading.

                If the image doesn\'t download properly or other issues occur, it might be wiser to use an extension with more options, such as <a href="https://www.awesomescreenshot.com/" target="_blank">Awesome Screenshot</a>, which allows you to save your project as a PDF or capture only a specific part of it.`
    }, {
        title: 'How should I go about creating a CYOA with this?',
        text: `First off, after figuring out what you want to make a CYOA about, find a color palette that fits the theme, you can use a <a href="https://color.adobe.com/nb/create/" target="_blank">Color theme generator</a> if you need help. Placing a repeating image in the background that fits the theme is always a good idea.

        Create the point system if you have one, it's not necessary, you can always go for the 'select x from each row' type of Cyoa. Now create the rows you have planned before-hand, give them names, and add any choices you have planned.`
    }, {
        title: 'What is a requirement and how do I create one?',
        text: `A requirement is something that can be created on both rows and choices and will decide if the row is visible, or if the choice can be activated.

        A requirement can be added to a row by pressing the key+ symbol in the right corner, and on the choice by pressing the button that says 'Requirement'.

        <b>True/False Requirement</b>
        - Checks whether a Choice is selected and evaluates the states of Variables, Words, and Global Requirements.
        
        <b>Comparison Requirement</b>
        - Compares the left-hand value against the right-hand value to evaluate the condition.
        - You can add multiple values to the right-hand side.
        
        <b>Or Requirement</b>
        - Combines multiple Requirements into a single condition. The condition is satisfied if at least one of the Requirements is met.
        
        <b>Custom Requirement</b>
        - Allows you to write your own expressions to evaluate a condition.
        - Supports all formulas available in Expression, with additional support for logical operators (excluding XOR), comparison operators, ternary operators, and variables.

        <i>Available Variables</i>
        - {point:Point ID} : Returns the current value of the specified Point Type.
        - {choice:Choice ID} : Returns the number of times the specified Choice has been selected. For non-Multi Choice types, returns 0 if unselected or 1 if selected.
        - {row:Row ID} : Returns the number of selected Choices in the specified Row.
        - {word:Word ID} : Returns the text value of the specified Word.
        - {variable:Variable ID} : Returns the specified Variable's value as a number (False: 0, True: 1).
        - {req:Requirement ID} : Returns the status of the specified Global Requirement as a number (False: 0, True: 1).

        More than one of these requirements can be added to each row, choice, addon, score and requirement.`
    }, {
        title: 'What is a Point-type and how do I create one?',
        text: `A point-type is a system where you can create some type of valuta, be it gold points, XP or just points, that the player can spend and earn trough their choices. These can be created in the dialog that pops up when you press the 'Feature' button in the top menu and can be added to choices by pressing the 'Score' button on a choice.

        In the 'Point Type' select you choose the point-type you have created, the value which needs to be in the negative if you want it to give the player points, and the text that will be shown before and after.

        If the 'Show Score?' checkbox is unchecked then the value and text will not show on the choice, in case you want to write it in the text or you want it to be hidden.`
    }, {
        title: 'How do I load and save my proejct?',
        text: `In the left sidebar of the creator, you'll see a button named 'Save/Load Project'. Pressing this button will lead you to a dialog where you can find a button that says 'Save to Disk'.

        Pressing on the button will take you to the explorer where you'll need to choose where to store it and what name to give it.`
    }, {
        title: 'How do I change the design of my project?',
        text: `If you look at the top bar in the image designer you'll see a button named 'Modify Design', click on this and a dialog with a lot of buttons will show itself. Each of these buttons will open another dialog where you can make changes to the design of whatever is written on it.

        An example will be that the 'Manage Filters' button will let you change the look of the deactivated and activated filters, and the 'Text' button will let you change the color, size, and font of the different texts on the page.

        Each row can have different designs if you press the Cog in the right corner of the row and flips the switch 'Use private styling?' in the dialog that pops up. Now the styling of the row will be whatever you change in the buttons that show up under.`
    }, {
        title: 'What is variables used for?',
        text: `At this point, variables can only be used with button rows and can be attached to a button when it is created. Clicking a button with a variable attached to it will push the id of the variable into the array where the ids of selected choices lie. This makes it possible to use the id in requirements for rows and choices.`
    }, {
        title: 'What is allowed choices and selected choices?',
        text: `In the edit-mode of the row, there is a text field that says 'Allowed Choices' and a text field that says 'Selected Choices'. The 'Allowed Choices' decides how many choices that the player can select at one time, write 1 in the text field and the user may only choose one. If there is no limit then let it stay 0.

        The 'Selected Choices' will show how many that is currently selected, and should normally be 0, if it is something else and none is selected then some wonky shit has happened, and you can clear it by changing the value to 0.
        `
    }, {
        title: 'What does the three switches on a row do?',
        text: `The three switches in the row when it is on edit-mode changes how the rows operate when pressed.

        The first one named 'Button?' will switch the image of the row out with a button, which in turn can be used to activate or deactivate variables, whose ids can be used in requirements.

        The second button will make it impossible for a player to change any of the choices, if one is selected then it will stay selected and visa versa. Good to use when the user should be given information or story, and not choices.

        The third button named 'Selected Choices?' can be used to make the row show all choices that have been selected, good to use at the end of the project to let the player see the choices they have made. A private row design should be used to make filters invisible.`
    }, {
        title: 'What is an Addon?',
        text: `An addon is a smaller choice in the choices.
        You can completely remove the choice’s title and text and instead add individual requirements to each addon, allowing different images or text to be displayed depending on the situation.

        There is also an option to make an addon selectable.
        A selectable addon is always placed below other addons and cannot use group or certain choice functions.
        When using border-image together with a selectable addon, depending on the image, the filter designs may not fully cover the choice.
        `
    }, {
        title: 'What is the image cropper and compressor?',
        text: `The image cropper and compressor can be found when someone presses the 'Change Image'-button on either a row or a choice and will open up in its own dialog.

        The cropper lets you change the height and width aspect of your image, and cut off parts that you don't need. To change the aspect you'll have to change the value of the two text fields, and then press the 'Change Aspect'-button. To crop the image you need to press the 'Crop Image'-button.

        The compressor cuts down the size of the image at the cost of its quality, which everyone should do to keep the project file small and thus the same with the bandwidth and storage cost. The image quality and the image scale text field shows the percentage to cut down to in quality and scale.

        Cutting down to 40sih percent quality will make little visible difference in most cases, but shave off up to 60-70 percent of the image file size.`
    }, {
        title: 'What is an Expression, and what kinds of formulas can be used?',
        text: `An Expression is a formula that can be used to calculate a score. When an Expression is used, the calculation is performed based on the moment the corresponding Choice is selected.

        The following types of formulas can be used in an Expression:

        <b>1. Arithmetic and modulo operations (+, -, *, /, %)</b>
        
        Examples: {point} + x, {point} - x, {point} * x, {point} / x, {point} % x

        <b>2. Built-in functions with one argument</b>
        - @abs: absolute value
        - @ceil: rounds up to the nearest integer
        - @floor: rounds down to the nearest integer
        - @round: rounds to the nearest integer
        - @sqrt: square root
        
        Example: @abs({point})

        <b>3. Built-in functions with two arguments</b>
        - @pow: exponentiation
        - @max: maximum value
        - @min: minimum value
        
        Example: @pow({point}, x)`
    }];
}
