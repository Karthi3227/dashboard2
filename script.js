document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const authScreen = document.getElementById('authScreen');
    const dashboard = document.getElementById('dashboard');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const authMessage = document.getElementById('authMessage');
    const welcomeName = document.getElementById('welcomeName');
    const logoutBtn = document.getElementById('logoutBtn');
    const profileImg = document.getElementById('profileImg');
    const previewImg = document.getElementById('previewImg');
    const imageUpload = document.getElementById('imageUpload');
    const uploadImgBtn = document.getElementById('uploadImgBtn');

    // Task Elements
    const taskInput = document.getElementById('taskInput');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const taskList = document.getElementById('taskList');

    // Notes
    const notesArea = document.getElementById('notesArea');
    const saveNotes = document.getElementById('saveNotes');

    // Weather
    const cityInput = document.getElementById('cityInput');
    const fetchWeather = document.getElementById('fetchWeather');
    const weatherInfo = document.getElementById('weatherInfo');
    const locationInfo = document.getElementById('locationInfo');

    // Timer
    const timerDisplay = document.getElementById('timerDisplay');
    const startTimer = document.getElementById('startTimer');
    const pauseTimer = document.getElementById('pauseTimer');
    const resetTimer = document.getElementById('resetTimer');
    const timerStatus = document.getElementById('timerStatus');

    // Quote
    const quoteDisplay = document.getElementById('quoteDisplay');

    let users = JSON.parse(localStorage.getItem('prodFlowUsers')) || {};
    let currentUser = null;
    let timerInterval = null;
    let timeLeft = 25 * 60;
    let isFocus = true;

    const API_KEY = 'YOUR_API_KEY'; // ⚠️ REPLACE WITH YOUR REAL OPENWEATHERMAP API KEY

    // Auth Functions
    function login(username, password) {
        if (users[username] && users[username].password === password) {
            currentUser = username;
            loadUserData();
            authScreen.classList.add('hidden');
            dashboard.classList.remove('hidden');
            welcomeName.textContent = username;
            fetchQuote();
            getCurrentLocationWeather(); // Auto load location + persistent weather
        } else {
            authMessage.textContent = 'Invalid username or password!';
        }
    }

    function signup(username, password) {
        if (!username || !password) {
            authMessage.textContent = 'Please fill in both fields!';
            return;
        }
        if (users[username]) {
            authMessage.textContent = 'Username already taken!';
        } else {
            users[username] = { 
                password, 
                tasks: [], 
                notes: '', 
                profileImg: '',
                lastCity: 'London' // default city
            };
            localStorage.setItem('prodFlowUsers', JSON.stringify(users));
            authMessage.textContent = 'Sign up successful! Please login.';
            authMessage.style.color = '#11998e';
        }
    }

    loginBtn.onclick = () => login(usernameInput.value.trim(), passwordInput.value);
    signupBtn.onclick = () => signup(usernameInput.value.trim(), passwordInput.value);

    logoutBtn.onclick = () => {
        if (confirm('Are you sure you want to logout?')) {
            currentUser = null;
            dashboard.classList.add('hidden');
            authScreen.classList.remove('hidden');
            usernameInput.value = passwordInput.value = '';
            authMessage.textContent = '';
        }
    };

    // Load User Data
    function loadUserData() {
        const userData = users[currentUser];
        taskList.innerHTML = '';
        userData.tasks.forEach((task, i) => addTaskToList(task.text, task.completed, i));
        notesArea.value = userData.notes || '';
        if (userData.profileImg) {
            profileImg.src = userData.profileImg;
            previewImg.src = userData.profileImg;
        }
        // Load last city into input
        cityInput.value = userData.lastCity || 'London';
    }

    // Tasks
    function addTaskToList(text, completed = false, index) {
        const li = document.createElement('li');
        li.innerHTML = `
            <span onclick="toggleTask(${index})" style="cursor:pointer; flex:1; ${completed ? 'text-decoration: line-through; opacity:0.6;' : ''}">${text}</span>
            <button onclick="deleteTask(${index})" style="background:#ff5252;color:white;border:none;padding:8px 14px;border-radius:10px;cursor:pointer;">Delete</button>
        `;
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        taskList.appendChild(li);
    }

    window.toggleTask = index => {
        users[currentUser].tasks[index].completed = !users[currentUser].tasks[index].completed;
        localStorage.setItem('prodFlowUsers', JSON.stringify(users));
        loadUserData();
    };

    window.deleteTask = index => {
        users[currentUser].tasks.splice(index, 1);
        localStorage.setItem('prodFlowUsers', JSON.stringify(users));
        loadUserData();
    };

    addTaskBtn.onclick = () => {
        const text = taskInput.value.trim();
        if (text) {
            users[currentUser].tasks.push({ text, completed: false });
            localStorage.setItem('prodFlowUsers', JSON.stringify(users));
            taskInput.value = '';
            loadUserData();
        }
    };

    // Notes
    saveNotes.onclick = () => {
        users[currentUser].notes = notesArea.value;
        localStorage.setItem('prodFlowUsers', JSON.stringify(users));
        alert('Notes saved successfully!');
    };

    // Profile Image
    uploadImgBtn.onclick = () => {
        const file = imageUpload.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = e => {
                const dataURL = e.target.result;
                users[currentUser].profileImg = dataURL;
                localStorage.setItem('prodFlowUsers', JSON.stringify(users));
                profileImg.src = dataURL;
                previewImg.src = dataURL;
                alert('Profile image updated!');
            };
            reader.readAsDataURL(file);
        }
    };

    // Weather - Persistent + Location
    async function fetchWeatherData(city) {
        if (!API_KEY || API_KEY === 'YOUR_API_KEY') {
            weatherInfo.innerHTML = '<p style="color:red;">Please add your OpenWeatherMap API key in app.js</p>';
            return;
        }
        try {
            const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`);
            const data = await res.json();
            if (data.cod === 200) {
                // Save last city
                users[currentUser].lastCity = city;
                localStorage.setItem('prodFlowUsers', JSON.stringify(users));

                weatherInfo.innerHTML = `
                    <strong>${data.name}, ${data.sys.country}</strong><br>
                    <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png" alt="weather" style="width:80px;"><br>
                    ${data.weather[0].description.charAt(0).toUpperCase() + data.weather[0].description.slice(1)}<br>
                    Temperature: ${data.main.temp}°C<br>
                    Feels like: ${data.main.feels_like}°C<br>
                    Humidity: ${data.main.humidity}%<br>
                    Wind: ${data.wind.speed} m/s
                `;
            } else {
                weatherInfo.innerHTML = '<p style="color:red;">City not found!</p>';
            }
        } catch (err) {
            weatherInfo.innerHTML = '<p style="color:red;">Error fetching weather</p>';
        }
    }

    function getCurrentLocationWeather() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(async pos => {
                const { latitude, longitude } = pos.coords;
                try {
                    const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric`);
                    const data = await res.json();
                    if (data.cod === 200) {
                        locationInfo.textContent = `Your Location: ${data.name}, ${data.sys.country}`;
                        users[currentUser].lastCity = data.name;
                        localStorage.setItem('prodFlowUsers', JSON.stringify(users));
                        cityInput.value = data.name;
                        fetchWeatherData(data.name);
                    }
                } catch {
                    loadLastCityWeather();
                }
            }, () => {
                locationInfo.textContent = 'Location access denied';
                loadLastCityWeather();
            });
        } else {
            locationInfo.textContent = 'Geolocation not supported';
            loadLastCityWeather();
        }
    }

    function loadLastCityWeather() {
        const lastCity = users[currentUser]?.lastCity || 'London';
        cityInput.value = lastCity;
        fetchWeatherData(lastCity);
    }

    fetchWeather.onclick = () => {
        const city = cityInput.value.trim() || 'London';
        fetchWeatherData(city);
    };

    // Quote
    async function fetchQuote() {
        try {
            const res = await fetch('https://api.quotable.io/random');
            const data = await res.json();
            quoteDisplay.innerHTML = `<em>"${data.content}"</em><br>— ${data.author}`;
        } catch {
            quoteDisplay.textContent = "Stay focused and keep pushing forward!";
        }
    }

    // Pomodoro Timer
    function updateTimer() {
        const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
        const secs = String(timeLeft % 60).padStart(2, '0');
        timerDisplay.textContent = `${mins}:${secs}`;
    }

    startTimer.onclick = () => {
        if (!timerInterval) {
            timerInterval = setInterval(() => {
                if (timeLeft > 0) {
                    timeLeft--;
                    updateTimer();
                } else {
                    clearInterval(timerInterval);
                    timerInterval = null;
                    alert(isFocus ? 'Focus time over! Take a break.' : 'Break over! Time to focus.');
                    isFocus = !isFocus;
                    timeLeft = isFocus ? 25 * 60 : 5 * 60;
                    timerStatus.textContent = isFocus ? 'Focus Session' : 'Break Time';
                    updateTimer();
                }
            }, 1000);
        }
    };

    pauseTimer.onclick = () => {
        clearInterval(timerInterval);
        timerInterval = null;
    };

    resetTimer.onclick = () => {
        clearInterval(timerInterval);
        timerInterval = null;
        timeLeft = 25 * 60;
        isFocus = true;
        timerStatus.textContent = 'Focus Session';
        updateTimer();
    };

    updateTimer();
});