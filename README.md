<h1>Not So Super Smash Bros</h1>

[![ci](https://github.com/jonhammond/not-so-super-smash-bros/actions/workflows/main.yml/badge.svg)](https://github.com/jonhammond/not-so-super-smash-bros/actions/workflows/main.yml)

<a href="https://notsosupersmashbros.jonhammond.org/">Link to Game</a>
<h3>Details: </h3>
  <p>Not So Super Smash Bros is a multiplayer game that mimics the Nintendo game of Super Smash Brothers. This game is built with socket.io and phaser.io. To play this game, you will need a few things: </p>
    <ul>
      <li>A second person (up to four)</li>
      <li>A computer</li>
      <li>Each person needs a smart phone</li>
    </ul>
  <p>You will then go to the link to the game on your computer and then each person will go to the same link on their phone as well. You will then on your computer click the 'HOST GAME' button and enter in the given number on your phone. Once you have more than one player, you can start the game! Each character has 100 HP points, whoever is the last one standing, wins! Remember to have fun!</p>

  <p> *** For those of you that are unsure on what Super Smash Brothers is, it is a multiplayer fighting game. You battle against the other people in the game by shooting them with your weapon. The controller that will appear on your phone has 5 buttons, left arrow to move left, right arrow to move right, a jump button, a fire button that allows you to shoot your opponents, and a star button that gives you a power up. The power up will let you shoot in multiple directions.*** </p>

  <h4>Star Button</h4>
    <p>Star button on your controller is your power up. Once you see your character change color of the game screen, your power up is activated. Press the star button to use it</p>

  <h3>Download</h3>
  <p>You must have Node.js 24 or newer installed in order to download this game</p>
    <p>To Download this game:</p>
      <ul>
        <li>Fork and clone</li>
        <li>Run npm install</li>
        <li>Run <code>npm run dev</code> (restarts on changes) or <code>npm start</code></li>
        <li>Open http://localhost:3000</li>
        <li>Run <code>npm test</code> to run the smoke test</li>
      </ul>

  <h3>Running with Docker</h3>
  <p>Alternatively, you can run the game using Docker (no need to install Node.js):</p>
    <ul>
      <li>Fork and clone</li>
      <li>Make sure Docker Desktop is running</li>
      <li>Run <code>docker compose up --build</code></li>
      <li>Access the game at http://localhost:3000</li>
    </ul>
  <p>See <a href="README.Docker.md">README.Docker.md</a> for detailed Docker instructions.</p>

  <h3>Controllers Layout:</h3>
  <hr>

  <img src="src/client/assets/readme/megacontroller.png">

  <h3>Individual Controllers:</h3>
  <hr>

  <img src="src/client/assets/readme/controllers2.JPG">

  <h3>Game Character Screen:</h3>
  <hr>

  <img src="src/client/assets/readme/splashpage.png">

  <h3>Game Screen:</h3>
  <hr>

  <img src="src/client/assets/readme/game.png">
