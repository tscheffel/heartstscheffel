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
            
            // testing only: add two cards into the hand stock just for testing
            // this.handStock.addCards([
            //     { id: 1, type: 2, type_arg: 4 }, // 4 of hearts
            //     { id: 2, type: 3, type_arg: 11 }, // Jack of clubs
            // ]); 

            // Cards in player's hand
            this.handStock.addCards(Array.from(Object.values(this.gamedatas.hand)));

            // map stocks
            this.tableauStocks = [];
            Object.values(gamedatas.players).forEach((player, index) => {
                // add player tableau stock
                this.tableauStocks[player.id] = new BgaCards.LineStock(
                    this.cardsManager,
                    document.getElementById(`tableau_${player.id}`)
                );

                this.handStock.setSelectionMode("single");

                // testing only
                // this.handStock.onCardClick = (card) => {
                //     alert("boom!");
                // };

                // card click handler
                this.handStock.onCardClick = (card) => {
                    this.onCardClick(card);
                };
                
                // TODO: fix tableauStocks

                // Cards played on table
                for (i in this.gamedatas.cardsontable) {
                    var card = this.gamedatas.cardsontable[i];
                    var player_id = card.location_arg;
                    this.tableauStocks[player_id].addCards([card]);
                }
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
        onUpdateActionButtons: function (stateName, args) {
            console.log("onUpdateActionButtons: " + stateName, args);

            if (this.isCurrentPlayerActive()) {
                switch (stateName) {
                case "playerTurn":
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
        
        onCardClick: function (card) {
            console.log("onCardClick", card);
            if (!card) return; // hmm
            switch (this.gamedatas.gamestate.name) {
                case "PlayerTurn":
                    // Can play a card
                    this.bgaPerformAction("actPlayCard", {
                        cardId: card.id, // this corresponds to the argument name in php, so it needs to be exactly the same
                    });
                    break;
                case "GiveCards":
                    // Can give cards TODO
                    break;
                default:
                    this.handStock.unselectAll();
                    break;
            }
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

        notif_newHand: function (args) {
            // We received a new full hand of 13 cards.
            this.handStock.removeAll();
            this.handStock.addCards(Array.from(Object.values(args.hand)));
        },

        notif_playCard: function (args) {
            // Play a card on the table
            this.tableauStocks[args.player_id].addCards([args.card]);
        },
        
        notif_trickWin: async function () {
            // We do nothing here (just wait in order players can view the 4 cards played before they're gone)
        },

        notif_giveAllCardsToPlayer: async function (args) {
            // Move all cards on table to given table, then destroy them
            const winner_id = args.player_id;

            await this.tableauStocks[winner_id].addCards(Array.from(Object.values(args.cards)));

            // TODO: cards has to dissapear after
        },
        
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
