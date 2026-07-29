(function()
 {
    // Enable The Undetected Adblocker
    const adblocker = true;

    // Enable The Popup remover (pointless if you have the Undetected Adblocker)
    const removePopup = false;

    // Checks for updates (Removes the popup)
    const updateCheck = true;

    // Enable debug messages into the console
    const debugMessages = true;

    // Enable custom modal
    // Uses SweetAlert2 library (https://cdn.jsdelivr.net/npm/sweetalert2@11) for the update version modal.
    // When set to false, the default window popup will be used. And the library will not be loaded.
    const updateModal = {
        enable: true, // if true, replaces default window popup with a custom modal
        timer: 5000, // timer: number | false
    };

    // Store the initial URL
    let currentUrl = window.location.href;

    // Used for if there is ad found
    let isAdFound = false;

    //used to see how meny times we have loopped with a ad active
    let adLoop = 0;

    //which step of the ad center flow we are on (see adCenterSteps)
    let adCenterStep = 0;

    //the "Block ad" flow, in order. One click per loop, each button only once.
    const adCenterSteps = [
        '.ytp-ad-button-icon',              // open the ad center
        '[label="Block ad"]',
        '.Eddif [label="CONTINUE"] button', // confirm
        '.zBmRhe-Bz112c'                    // close the ad center
    ];

    let hasIgnoredUpdate = false;

    //Set everything up here
    log("Script started");

    if (adblocker) removeAds();
    if (removePopup) popupRemover();

    // Remove Them pesski popups
    function popupRemover() {
        setInterval(() => {
            const modalOverlay = document.querySelector("tp-yt-iron-overlay-backdrop");
            const popup = document.querySelector(".style-scope ytd-enforcement-message-view-model");
            const popupButton = document.getElementById("dismiss-button");

            var video = document.querySelector('video');

            const bodyStyle = document.body.style;
            bodyStyle.setProperty('overflow-y', 'auto', 'important');

            if (modalOverlay) {
                modalOverlay.removeAttribute("opened");
                modalOverlay.remove();
            }

            if (popup) {
                log("Popup detected, removing...");

                if(popupButton) popupButton.click();

                popup.remove();
                video.play();

                setTimeout(() => {
                    video.play();
                }, 500);

                log("Popup removed");
            }
            // Check if the video is paused after removing the popup
            if (!video.paused) return;
            // UnPause The Video
            video.play();

        }, 1000);
    }
    // undetected adblocker method
    function removeAds()
    {
        log("removeAds()");

        var videoPlayback = 1;

        setInterval(() =>{

            var video = document.querySelector('video');
            const ad = [...document.querySelectorAll('.ad-showing')][0];


            //remove page ads
            if (window.location.href !== currentUrl) {
                currentUrl = window.location.href;
                removePageAds();
            }

            if (ad)
            {
                isAdFound = true;
                adLoop = adLoop + 1;

                //
                // ad center method
                //

                // If we tried 10 times we can assume it won't work this time (This stops the weird pause/freeze on the ads)

                if(adLoop >= 10){
                    if (video) video.play();
                }
                // Walk the flow one step per loop instead of clicking every button
                // every 50ms. Re-clicking "open ad center" on each pass is what made
                // the panel flash open and shut over and over.
                else if(adCenterStep < adCenterSteps.length){
                    const nextButton = document.querySelector(adCenterSteps[adCenterStep]);

                    // Step isn't on screen yet, try again on the next loop
                    if (nextButton) {
                        nextButton.click();
                        adCenterStep = adCenterStep + 1;
                    }
                }

              var popupContainer = document.querySelector('body > ytd-app > ytd-popup-container > tp-yt-paper-dialog');
              if (popupContainer)
                // popupContainer persists, lets not spam
                if (popupContainer.style.display == "")
                  popupContainer.style.display = 'none';

                //
                // Speed Skip Method
                //
                log("Found Ad");


                // The real skip button. Clicking this ends the ad instantly, so if it
                // works we can leave the video alone entirely.
                const skipButtons = ['.ytp-ad-skip-button-modern', '.ytp-ad-skip-button', '.videoAdUiSkipButton'];

                // The slot/container around it. These are on the page during the
                // un-skippable countdown too, so clicking one is not a real skip.
                const skipButtonContainers = ['.ytp-ad-skip-button-container', '.ytp-ad-skip-button-slot'];

                let skipped = false;

                skipButtons.forEach(selector => {
                    document.querySelectorAll(selector).forEach(element => {
                        // offsetParent is null while the button is still hidden behind
                        // the countdown, and clicking it then does nothing.
                        if (element.offsetParent === null) return;

                        element.click();
                        skipped = true;
                    });
                });

                skipButtonContainers.forEach(selector => {
                    document.querySelectorAll(selector).forEach(element => {
                        element.click();
                    });
                });

                // Add a little bit of obfuscation when skipping to the end of the video.
                if (video && !skipped){

                    video.playbackRate = 10;
                    video.volume = 0;
                    video.play();

                    // duration is NaN until the ad's own metadata loads. The old code
                    // read `video.duration + randomNumber || 0`, which parses as
                    // `(video.duration + randomNumber) || 0` and so seeks back to 0 on
                    // NaN, restarting the ad on every loop instead of ending it.
                    if (isFinite(video.duration) && video.duration > 0 && video.currentTime < video.duration) {
                        const randomNumber = Math.random() * (0.5 - 0.1) + 0.1;
                        video.currentTime = video.duration + randomNumber;
                    }
                }

                log("skipped Ad (✔️)");

            } else {

                //check for unreasonale playback speed
                if(video && video?.playbackRate == 10){
                    video.playbackRate = videoPlayback;
                }

                if (isAdFound){
                    isAdFound = false;

                    // this is right after the ad is skipped
                    // fixes if you set the speed to 2x and an ad plays, it sets it back to the default 1x


                    //somthing bugged out default to 1x then
                    if (videoPlayback == 10) videoPlayback = 1;
                    if(video && isFinite(videoPlayback)) video.playbackRate = videoPlayback;

                    //set ad loop back to the defualt
                    adLoop = 0;

                    //next ad gets a fresh run at the ad center flow
                    adCenterStep = 0;
                }
                else{
                    if(video) videoPlayback = video.playbackRate;
                }
            }

        }, 50)

        removePageAds();
    }

    //removes ads on the page (not video player ads)
    function removePageAds(){

        // The hiding rules now live in blocker.css, which the manifest injects at
        // document_start. Building them here appended a fresh <style> on every SPA
        // navigation and only ran after the ads had already painted.
        const sponsor = document.querySelectorAll("div#player-ads.style-scope.ytd-watch-flexy, div#panels.style-scope.ytd-watch-flexy");

        sponsor?.forEach((element) => {
             if (element.getAttribute("id") === "rendering-content") {
                element.childNodes?.forEach((childElement) => {
                  if (childElement?.data.targetId && childElement?.data.targetId !=="engagement-panel-macro-markers-description-chapters"){
                      //Skipping the Chapters section
                        element.style.display = 'none';
                    }
                   });
            }
         });

        log("Removed page ads (✔️)");
    }

    // Used for debug messages
    function log(log, level = 'l', ...args) {
        if (!debugMessages) return;

        const prefix = 'Remove Adblock Thing:'
        const message = `${prefix} ${log}`;
        switch (level) {
            case 'e':
            case 'err':
            case 'error':
                console.error(message, ...args);
                break;
            case 'l':
            case 'log':
                console.log(message, ...args);
                break;
            case 'w':
            case 'warn':
            case 'warning':
                console.warn(message, ...args);
                break;
            case 'i':
            case 'info':
            default:
        console.info(message, ...args);
        break
    }
    }

})();
