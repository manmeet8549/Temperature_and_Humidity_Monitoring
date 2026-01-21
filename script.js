/******************** CONFIGURATION ********************/
const CHANNEL_ID = "YOUR_CHANNEL_ID";        // <-- put your ThingSpeak Channel ID
const READ_API_KEY = "D335IVKX60TK0MCY";     // Read API Key
const WRITE_API_KEY = "EJJPGKCRTLWJ5SA9";    // Write API Key
const UPDATE_INTERVAL = 20000;               // 20 seconds (ThingSpeak limit)

/******************** DOM ELEMENTS ********************/
const tempEl = document.getElementById("temp");
const humEl = document.getElementById("hum");
const statusEl = document.getElementById("status");

/******************** CHART SETUP ********************/
const ctx = document.getElementById("chart").getContext("2d");

const chart = new Chart(ctx, {
  type: "line",
  data: {
    labels: [],
    datasets: [
      {
        label: "Temperature (°C)",
        data: [],
        borderColor: "#ef4444",
        backgroundColor: "rgba(239,68,68,0.1)",
        tension: 0.3
      },
      {
        label: "Humidity (%)",
        data: [],
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59,130,246,0.1)",
        tension: 0.3
      }
    ]
  },
  options: {
    responsive: true,
    animation: false,
    scales: {
      y: {
        beginAtZero: true
      }
    }
  }
});

/******************** FETCH DATA FROM THINGSPEAK ********************/
async function fetchData() {
  try {
    const url = `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds/last.json?api_key=${READ_API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();

    if (!data.field1 || !data.field2) return;

    const temperature = parseFloat(data.field1);
    const humidity = parseFloat(data.field2);
    const mode = data.field3 || "room";

    /* Update values */
    tempEl.textContent = temperature.toFixed(1) + " °C";
    humEl.textContent = humidity.toFixed(1) + " %";

    /* Status logic (same as NodeMCU) */
    let critical = false;

    if (mode === "atmosphere" && (temperature > 40 || humidity < 30))
      critical = true;
    else if (mode === "agriculture" && (temperature > 35 || humidity < 50))
      critical = true;
    else if (mode === "room" && (temperature > 25 || humidity > 70))
      critical = true;

    statusEl.textContent = critical ? "CRITICAL" : "NORMAL";
    statusEl.className = critical ? "critical" : "normal";

    /* Update graph */
    const time = new Date().toLocaleTimeString();

    chart.data.labels.push(time);
    chart.data.datasets[0].data.push(temperature);
    chart.data.datasets[1].data.push(humidity);

    if (chart.data.labels.length > 12) {
      chart.data.labels.shift();
      chart.data.datasets.forEach(ds => ds.data.shift());
    }

    chart.update();

  } catch (error) {
    console.error("Error fetching data:", error);
  }
}

/******************** SET MODE (WRITE TO THINGSPEAK) ********************/
function setMode(mode) {
  const url =
    `https://api.thingspeak.com/update?api_key=${WRITE_API_KEY}&field3=${mode}`;

  fetch(url)
    .then(() => {
      alert("Mode changed to: " + mode);
    })
    .catch(err => {
      console.error("Mode update failed:", err);
    });
}

/******************** AUTO UPDATE ********************/
fetchData();                               // First fetch
setInterval(fetchData, UPDATE_INTERVAL);  // Repeat
