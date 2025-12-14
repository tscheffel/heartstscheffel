/**
 *------
 * BGA framework: Gregory Isabelli & Emmanuel Colin & BoardGameArena
 * HeartsTscheffel implementation : © <Your name here> <Your email address here>
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 *
 * heartstscheffel.js
 *
 * HeartsTscheffel user interface script
 * 
 * In this file, you are describing the logic of your user interface, in Javascript language.
 *
 */

define([
  "dojo",
  "dojo/_base/declare",
  "ebg/core/gamegui",
  "ebg/counter",
  getLibUrl("bga-animations", "1.x"), // the lib uses bga-animations so this is required!
  getLibUrl("bga-cards", "1.x"), // bga-cards itself
],
function (dojo, declare, gamegui, counter, BgaAnimations, BgaCards) {  // IMPORTANT: parameter order must match the defined list above
    return declare("bgagame.heartstscheffel", ebg.core.gamegui, {
        constructor: function(){
            console.log('heartstscheffel constructor');
            Object.assign(this, this.bga);
              
            // Here, you can init the global variables of your user interface
            // Example:
            // this.myGlobalValue = 0;

        },
        
        /*
            setup:
            
            This method must set up the game user interface according to current game situation specified
            in parameters.
            
            The method is called each time the game interface is displayed to a player, ie:
            _ when the game starts
            _ when a player refreshes the game page (F5)
            
            "gamedatas" argument contains all datas retrieved by your "getAllDatas" PHP method.
        */
        
        setup: function( gamedatas )
        {
            console.log( "Starting game setup" );

            // Add divs to represent player table and hand area
            document.getElementById('game_play_area').insertAdjacentHTML('beforeend', `
                <div id="myhand_wrap" class="whiteblock">
                    <b id="myhand_label">${_('My hand')}</b>
                    <div id="myhand">
                        <div class="fakecard"></div>
                    </div>
                </div>
            `);

            // Example to add a div on the game area
            this.gameArea.getElement().insertAdjacentHTML('beforeend', `
                <div id="player-tables"></div>
            `);
            
            // Setting up player boards
            // Object.values(gamedatas.players).forEach(player => {
            //     // example of setting up players boards
            //     this.playerPanels.getElement(player.id).insertAdjacentHTML('beforeend', `
            //         <span id="energy-player-counter-${player.id}"></span> Energy
            //     `);
            //     const counter = new ebg.counter();
            //     counter.create(`energy-player-counter-${player.id}`, {
            //         value: player.energy,
            //         playerCounter: 'energy',
            //         playerId: player.id
            //     });

            //     // example of adding a div for each player
            //     document.getElementById('player-tables').insertAdjacentHTML('beforeend', `
            //         <div id="player-table-${player.id}">
            //             <strong>${player.name}</strong>
            //             <div>Hello World</div>
            //         </div>
            //     `);
            // });
            
            // Setting up player boards
            const numPlayers = Object.keys(gamedatas.players).length;  // get player count
            Object.values(gamedatas.players).forEach((player, index) => {  // loop through each player
                document.getElementById("player-tables").insertAdjacentHTML("beforeend",
                    // insert html to create the play area for each player
                    `
                        <div class="playertable whiteblock playertable_${index}">
                            <div class="playertablename" style="color:#${player.color};">${player.name}</div>
                            <div id="tableau_${player.id}"></div>
                        </div>
                    `
                );
            });


            // TODO: Set up your game interface here, according to "gamedatas"
            
 
            // create the animation manager, and bind it to the `game.bgaAnimationsActive()` function
            this.animationManager = new BgaAnimations.Manager({
                animationsActive: () => this.bgaAnimationsActive(),
            });

            // define constants for card width and height in pixels
            const cardWidth = 100;
            const cardHeight = 135;

            // create the card manager
            // We tell it how to get unique id of each card (getId), and how to setup the div representing the front of the card (setupFrontDiv). 
            // In this function we set data attributes for type and type_arg which we will use later, and we set background position to show correct part of sprite image.
            this.cardsManager = new BgaCards.Manager({
                animationManager: this.animationManager,
                type: "ha-card", // the "type" of our cards in css
                getId: (card) => card.id,

                cardWidth: cardWidth,
                cardHeight: cardHeight,
                cardBorderRadius: "5%",
                setupFrontDiv: (card, div) => {
                div.dataset.type = card.type; // suit 1..4
                div.dataset.typeArg = card.type_arg; // value 2..14
                div.style.backgroundPositionX = `calc(100% / 14 * (${card.type_arg} - 2))`; // 14 is number of columns in stock image minus 1
                div.style.backgroundPositionY = `calc(100% / 3 * (${card.type} - 1))`; // 3 is number of rows in stock image minus 1
                this.addTooltipHtml(div.id, `tooltip of ${card.type}`);
                },
            });

            // create a hand stock component which will represent player's hand. It is attached to div with id "myhand".
            this.handStock = new BgaCards.HandStock(
                this.cardsManager,
                document.getElementById("myhand")
            );
            
            // add two cards into the hand stock just for testing
            this.handStock.addCards([
                { id: 1, type: 2, type_arg: 4 }, // 4 of hearts
                { id: 2, type: 3, type_arg: 11 }, // Jack of clubs
            ]); 

            // map stocks
            this.tableauStocks = [];
            Object.values(gamedatas.players).forEach((player, index) => {
                // add player tableau stock
                this.tableauStocks[player.id] = new BgaCards.LineStock(
                    this.cardsManager,
                    document.getElementById(`tableau_${player.id}`)
                );

                this.handStock.setSelectionMode("single");
                this.handStock.onCardClick = (card) => {
                    alert("boom!");
                };
                
                // TODO: fix tableauStocks
                this.tableauStocks[player.id].addCards([
                    { id: index + 10, type: index + 1, type_arg: index + 2 },
                ]);
            });

            // Setup game notifications to handle (see "setupNotifications" method below)
            this.setupNotifications();

            console.log( "Ending game setup" );
        },
       

        ///////////////////////////////////////////////////
        //// Game & client states
        
        // onEnteringState: this method is called each time we are entering into a new game state.
        //                  You can use this method to perform some user interface changes at this moment.
        //
        onEnteringState: function( stateName, args )
        {
            console.log( 'Entering state: '+stateName, args );
            
            switch( stateName )
            {
            
            /* Example:
            
            case 'myGameState':
            
                // Show some HTML block at this game state
                document.getElementById('my_html_block_id').style.display = 'block';
                
                break;
           */
           
           
            case 'dummy':
                break;
            }
        },

        // onLeavingState: this method is called each time we are leaving a game state.
        //                 You can use this method to perform some user interface changes at this moment.
        //
        onLeavingState: function( stateName )
        {
            console.log( 'Leaving state: '+stateName );
            
            switch( stateName )
            {
            
            /* Example:
            
            case 'myGameState':
            
                // Hide the HTML block we are displaying only during this game state
                document.getElementById('my_html_block_id').style.display = 'none';
                
                break;
           */
           
           
            case 'dummy':
                break;
            }               
        }, 

        // onUpdateActionButtons: in this method you can manage "action buttons" that are displayed in the
        //                        action status bar (ie: the HTML links in the status bar).
        //        
        onUpdateActionButtons: function( stateName, args )
        {
            console.log( 'onUpdateActionButtons: '+stateName, args );
                      
            if( this.isCurrentPlayerActive() )
            {            
                switch( stateName )
                {
                 case 'PlayerTurn':    
                    const playableCardsIds = args.playableCardsIds; // returned by the argPlayerTurn

                    // Add test action buttons in the action status bar, simulating a card click:
                    playableCardsIds.forEach(
                        cardId => this.statusBar.addActionButton(_('Play card with id ${card_id}').replace('${card_id}', cardId), () => this.onCardClick(cardId))
                    ); 

                    this.statusBar.addActionButton(_('Pass'), () => this.actions.performAction("actPass"), { color: 'secondary' }); 
                    break;
                }
            }
        },        

        ///////////////////////////////////////////////////
        //// Utility methods
        
        /*
        
            Here, you can defines some utility methods that you can use everywhere in your javascript
            script.
        
        */


        ///////////////////////////////////////////////////
        //// Player's action
        
        /*
        
            Here, you are defining methods to handle player's action (ex: results of mouse click on 
            game objects).
            
            Most of the time, these methods:
            _ check the action is possible at this game state.
            _ make a call to the game server
        
        */
        
        // Example:
        
        onCardClick: function( card_id )
        {
            console.log( 'onCardClick', card_id );

            this.actions.performAction("actPlayCard", { 
                card_id,
            }).then(() =>  {                
                // What to do after the server call if it succeeded
                // (most of the time, nothing, as the game will react to notifs / change of state instead)
            });        
        },    

        
        ///////////////////////////////////////////////////
        //// Reaction to cometD notifications

        /*
            setupNotifications:
            
            In this method, you associate each of your game notifications with your local method to handle it.
            
            Note: game notification names correspond to "notifyAllPlayers" and "notifyPlayer" calls in
                  your heartstscheffel.game.php file.
        
        */
        setupNotifications: function()
        {
            console.log( 'notifications subscriptions setup' );
            
            // automatically listen to the notifications, based on the `notif_xxx` function on this class.
            this.notifications.setupPromiseNotifications();
        },  
        
        // TODO: from this point and below, you can write your game notifications handling methods
        
        /*
        Example:
        
        notif_cardPlayed: async function( args )
        {
            console.log( 'notif_cardPlayed' );
            console.log( args );
            
            // Note: args contains the arguments specified during you "notifyAllPlayers" / "notifyPlayer" PHP call
            
            // TODO: play the card in the user interface.
        },    
        
        */
   });             
});
