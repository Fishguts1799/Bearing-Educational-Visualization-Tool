// script.js
// Handles calculations, results, spectrum plotting

document.getElementById("calcBtn").addEventListener("click", calculate);

// Slowdown slider
document.getElementById("slowdown").addEventListener("input", (e) => {
  window.slowdownFactor = parseFloat(e.target.value);
  document.getElementById("slowVal").textContent = window.slowdownFactor;
});
window.slowdownFactor = 200; // default

// Update defect dynamically
document.getElementById("defect").addEventListener("change", () => {
  if (window.params) {
    window.params.defect = document.getElementById("defect").value;
    plotSpectrum(window.params.shaftRPM,
                 [window.params.FTF, window.params.BPFO, window.params.BPFI, window.params.BSF].map(f => f*60),
                 window.params.defect);
  }
});

function calculate() {
  const pitch = parseFloat(document.getElementById("pitchDiameter").value);
  const ball = parseFloat(document.getElementById("ballDiameter").value);
  const angle = parseFloat(document.getElementById("contactAngle").value) * Math.PI / 180;
  const shaftRPM = parseFloat(document.getElementById("shaftRPM").value);
  const nBalls = parseInt(document.getElementById("numBalls").value);
  const defect = document.getElementById("defect").value;

  const fr = shaftRPM / 60; // shaft frequency Hz

  // Defect frequency equations
  const FTF  = 0.5 * fr * (1 - (ball/pitch) * Math.cos(angle));
  const BPFO = (nBalls/2) * fr * (1 - (ball/pitch) * Math.cos(angle));
  const BPFI = (nBalls/2) * fr * (1 + (ball/pitch) * Math.cos(angle));
  const BSF  = (pitch/(2*ball)) * fr * (1 - ((ball/pitch)**2) * Math.cos(angle)**2);

  // Save parameters globally for animation
  window.params = { pitch, ball, shaftRPM, nBalls, FTF, BPFO, BPFI, BSF, defect };

  // Results table
const tbl = `
  <table border="1" style="border-collapse:collapse; width:50%; text-align:center;">
    <tr style="background:#f0f0f0;">
      <th style="padding:8px;">Defect</th>
      <th style="padding:8px;">Hz</th>
      <th style="padding:8px;">RPM</th>
      <th style="padding:8px;">Multiple of 1x</th>
    </tr>
    <tr>
      <td style="padding:8px;">FTF (Cage)</td>
      <td style="padding:8px;">${FTF.toFixed(2)}</td>
      <td style="padding:8px;">${(FTF*60).toFixed(1)}</td>
      <td style="padding:8px;">x${(FTF/fr).toFixed(2)}</td>
    </tr>
    <tr>
      <td style="padding:8px;">BPFO (Outer)</td>
      <td style="padding:8px;">${BPFO.toFixed(2)}</td>
      <td style="padding:8px;">${(BPFO*60).toFixed(1)}</td>
      <td style="padding:8px;">x${(BPFO/fr).toFixed(2)}</td>
    </tr>
    <tr>
      <td style="padding:8px;">BPFI (Inner)</td>
      <td style="padding:8px;">${BPFI.toFixed(2)}</td>
      <td style="padding:8px;">${(BPFI*60).toFixed(1)}</td>
      <td style="padding:8px;">x${(BPFI/fr).toFixed(2)}</td>
    </tr>
    <tr>
      <td style="padding:8px;">BSF (Ball)</td>
      <td style="padding:8px;">${BSF.toFixed(2)}</td>
      <td style="padding:8px;">${(BSF*60).toFixed(1)}</td>
      <td style="padding:8px;">x${(BSF/fr).toFixed(2)}</td>
    </tr>
  </table>`;

  document.getElementById("results").innerHTML = tbl;

  // Spectrum plot
  plotSpectrum(shaftRPM, [FTF, BPFO, BPFI, BSF].map(f => f*60), defect);
}

function plotSpectrum(shaftRPM, freqsRPM, defect) {
  const labels = ["FTF","BPFO","BPFI","BSF","Shaft"];
  const colors = ["green","blue","red","orange","black"];
  const ids    = ["cage","outer","inner","ball","shaft"];
  const allFreqs = [...freqsRPM, shaftRPM]; // add shaft line at end

  const shapes = allFreqs.map((f,i)=>({
    type:"line", x0:f, x1:f, y0:0, y1:1, xref:"x", yref:"paper",
    line:{color:colors[i], width:(defect===ids[i]?3:1), dash:"solid"}
  }));

  const data = [];

  // Add markers at top of each frequency line
  labels.forEach((lab,i)=>data.push({
    x:[allFreqs[i]], y:[1],
    mode:"markers", name: lab,
    text:[lab], textposition:"top center",
    marker:{color:colors[i], size:(defect===ids[i]?12:8)}
  }));

  Plotly.newPlot("spectrumPlot", data, {
    title:"Defect Frequencies (RPM)",
    xaxis:{title:"Frequency (RPM)", range:[0, shaftRPM*6]},
    yaxis:{title:"Amplitude", showticklabels:false}, // remove fake amplitude axis
    shapes:shapes,
    showlegend:true
  });
}

