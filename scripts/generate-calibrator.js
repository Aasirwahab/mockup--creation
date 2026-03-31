const fs = require('fs');

const images = [
  'luxury_desktop_1.png',
  'luxury_desktop_2.png',
  'luxury_desktop_3.png',
  'luxury_desktop_4.png',
  'luxury_desktop_5.png'
];

let html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { background: #111; color: white; font-family: sans-serif; }
    .container { margin: 20px 0; border: 1px solid #333; padding: 10px; }
    img { max-width: 100%; border: 1px solid #555; cursor: crosshair; }
    pre { background: #000; padding: 10px; }
  </style>
</head>
<body>
  <h1>Mockup Calibration</h1>
  <p>Click 4 corners (TL, TR, BR, BL) on each image to get coordinates.</p>
`;

for (let i = 0; i < images.length; i++) {
  const img = images[i];
  html += `
  <div class="container" id="container-${i}">
    <h3>${img}</h3>
    <img src="/mockups/${img}" id="img-${i}" onclick="recordClick(event, ${i})" />
    <pre id="output-${i}">Corners: []</pre>
  </div>
  `;
}

html += `
  <script>
    const data = {};
    function recordClick(e, index) {
      if (!data[index]) data[index] = [];
      if (data[index].length >= 4) data[index] = []; // reset
      
      const rect = e.target.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      
      data[index].push({ x: Number(x.toFixed(3)), y: Number(y.toFixed(3)) });
      
      document.getElementById('output-' + index).innerText = JSON.stringify(data[index], null, 2);
    }
  </script>
</body>
</html>
`;

fs.writeFileSync('./public/calibrate.html', html);
console.log("Calibration page created at http://localhost:3000/calibrate.html");
