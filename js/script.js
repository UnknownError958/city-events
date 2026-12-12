//Без збірки React із JSX потребує підключення Babel standalone, який транслює JSX у браузері під час завантаження сторінки,
//  що може бути повільніше за попередню компіляцію

const EventCard = {
    props: ['id', 'title', 'category', 'date', 'location', 'isFavorite'],
    emits: ['select', 'toggle-favorite'],
    
    computed: 
    {
        daysUntil() 
        {
            const parts = this.date.split('.');
            const eventDate = new Date(parts[2], parts[1] - 1, parts[0]);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            const timeLeft = eventDate - today;
            const daysLeft = Math.round(timeLeft / (1000 * 60 * 60 * 24));
            
            return daysLeft;
        },
        progressPercent() 
        {
            const maxDays = 365;
            if (this.daysUntil <= 0) return 0;
            if (this.daysUntil >= maxDays) return 100;
            return Math.round((this.daysUntil / maxDays) * 100);
        },
        categoryClass() 
        {
            if (this.category === 'Музика') return 'category-music';
            if (this.category === 'Театр') return 'category-theatre';
            if (this.category === 'Виставка') return 'category-exhibition';
            if (this.category === 'Спорт') return 'category-sports';
            if (this.category === 'Свято') return 'category-holiday';
            return '';
        }
    },
    methods: 
    {
        selectEvent() 
        {
            this.$emit('select', 
            {
                id: this.id,
                title: this.title,
                category: this.category,
                date: this.date,
                location: this.location,
                daysUntil: this.daysUntil
            });
        },
        onToggleFavorite() 
        {
            this.$emit('toggle-favorite', this.id);
        }
    },

    template: `
        <article :class="['event-card', categoryClass]" :data-date="date"
                tabindex="0" @click="selectEvent" @keyup.enter="selectEvent">
                <button 
                    type="button" 
                    class="fav-btn" 
                    :class="{ active: isFavorite }"
                    @click.stop="onToggleFavorite"
                    title="Додати в обране">
                    {{ isFavorite ? '❤︎' : '♡' }}
                </button>

            <div class="event-progress">
                <div class="event-progress-fill" :style="{ '--progress-width': progressPercent + '%' }">
                </div>
            </div>
            
            <span class="badge">{{ category }}</span>
            <h3>{{ title }}</h3>
            <span style="position: absolute; bottom: 15px; right: 10px; color: white; font-size: 0.85rem; font-weight: bold;">
                {{ daysUntil < 0 ? 'Подія минула' : 'Днів: ' + daysUntil }}
            </span>
        </article>
    `
};

const STORAGE_KEY = 'appEvents';
const DB_NAME = 'CityEventsDB';
const DB_VERSION = 1;
const STORE_NAME = 'savedEvents';

// Відкриття БД IndexedDB
function openDB() 
{
    return new Promise((resolve, reject) => 
    {
        if (!window.indexedDB) 
        {
            reject(new Error('Ваш браузер не підтримує IndexedDB.'));
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => 
        {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) 
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function saveToLocalStorage(items) 
{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function loadFromLocalStorage(defaultItems = []) 
{
    try 
    {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : defaultItems;
    } 
    catch (error) 
    {
        console.error('Пошкоджені дані в localStorage:', error);
        return defaultItems;
    }
}
// Додавання/оновлення запису
async function addItem(item) 
{
    const db = await openDB();
    return new Promise((resolve, reject) => 
    {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put({ ...item });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}
// Оновлення запису
const updateItem = async (item) => addItem(item);

// Отримання всіх записів
async function getAllItems() 
{
    const db = await openDB();
    return new Promise((resolve, reject) => 
    {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}
// Видалення запису за id
async function deleteItem(id) 
{
    const db = await openDB();
    return new Promise((resolve, reject) => 
    {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

const MIGRATED_KEY = 'migrated';
// Одноразова міграція з localStorage

async function migrateFromLocalStorage() 
{
    if (localStorage.getItem(MIGRATED_KEY) === 'true') 
        return;

    const existingItems = await getAllItems();
    const favoriteItems = loadFromLocalStorage([]).filter(item => item.isFavorite);

    if (existingItems.length === 0 && favoriteItems.length > 0) 
    {
        for (const item of favoriteItems) 
            await addItem(item);
    }

    localStorage.setItem(MIGRATED_KEY, 'true');
}

Vue.createApp({
    components: 
    {
        'event-card': EventCard
    },
    data() 
    {
        return {
            events: [
                { id: 1, title: 'Джазовий вечір просто неба', category: 'Музика', location: 'Ботанічний сад', date: '25.10.2027', isFavorite: false },
                { id: 2, title: 'Прем\'єра вистави «Тіні»', category: 'Театр', location: 'Драматичний театр ім. Лесі Українки', date: '26.11.2026', isFavorite: false },
                { id: 3, title: 'Виставка робототехніки', category: 'Виставка', location: 'Міський виставковий центр', date: '30.09.2027', isFavorite: false },
                { id: 4, title: 'Турнір з вуличного баскетболу', category: 'Спорт', location: 'Спортивний майданчик «Авангард»', date: '29.10.2026', isFavorite: false },
                { id: 5, title: 'Акустичний концерт', category: 'Музика', location: 'Арт-простір «Культура»', date: '26.12.2026', isFavorite: false }
            ],
            nextId: 6,
            loading: false,
            error: null,
            selectedCategory: 'Всі',
            selectedEvent: null,

            newEvent: 
            {
                title: '',
                category: 'Музика',
                location: '',
                date: ''
            }
        };
    },
    async mounted() 
    {
        try 
        {
            await migrateFromLocalStorage();
            await this.refreshEvents();
        } 
        catch (error) 
        {
            console.error(error);
            this.error = 'IndexedDB недоступна.';
        }
    },
    computed: 
    {
        filteredEvents() 
        {
            let result = this.events;
            if (this.selectedCategory === 'Обрані') 
                result = this.events.filter(event => event.isFavorite);
            else if (this.selectedCategory !== 'Всі') 
                result = this.events.filter(event => event.category === this.selectedCategory);

            const today = new Date().setHours(0, 0, 0, 0);
            const parseDate = (dateStr) => 
            {
                const [day, month, year] = dateStr.split('.');
                return new Date(year, month - 1, day);
            };

            return [...result].sort((a, b) => 
            {
                const dateA = parseDate(a.date);
                const dateB = parseDate(b.date);

                return (dateA < today) - (dateB < today) || dateA - dateB;
            });
        }
    },
    methods: 
    {
        selectEvent(event)
        {
            this.error = null;
            if (this.selectedEvent && this.selectedEvent.id === event.id)
                this.selectedEvent = null;
            else
                this.selectedEvent = event;
        },
        async loadData() 
        {
            this.loading = true;
            this.error = null;
            const url = 'https://date.nager.at/api/v3/PublicHolidays/2026/UA';

            try 
            {
                const response = await fetch(url);
                if (!response.ok) 
                {
                    throw new Error('Дані про події не знайдено');
                }
                
                const data = await response.json();
                
                const adaptedEvents = data.map(holiday => (
                {
                    id: this.nextId++,
                    title: holiday.localName,
                    category: 'Свято',
                    location: 'Загальноміська подія',
                    date: holiday.date.split('-').reverse().join('.'),
                    isFavorite: false
                }));

                const newHolidays = data.filter(holiday => 
                {
                    const formattedDate = holiday.date.split('-').reverse().join('.');
                    return !this.events.some(e => e.title === holiday.localName && e.date === formattedDate);
                }).map(holiday => (
                {
                    id: this.nextId++,
                    title: holiday.localName,
                    category: 'Свято',
                    location: 'Загальноміська подія',
                    date: holiday.date.split('-').reverse().join('.'),
                    isFavorite: false
                }));

                this.events.push(...newHolidays);
            } 
            catch (error) 
            {
                if (error.message === 'Failed to fetch' || error.name === 'TypeError') 
                {
                    this.error = 'Помилка мережі';
                }
                else 
                {
                    this.error = error.message;
                }
                
                console.error('Деталі помилки: ', error);
            } 
            finally 
            {
                this.loading = false;
            }
        },


        handleInvalidTitle(event) 
        {
            const titleInput = event.target;
            
            if (titleInput.validity.valueMissing)
                titleInput.setCustomValidity('Поле є обов\'язковим!');
            else if (titleInput.validity.patternMismatch)
                titleInput.setCustomValidity('Назва занадто коротка! Введіть щонайменше 3 символи.');
        },

        clearTitleValidity(event) 
        {
            const titleInput = event.target;
            titleInput.setCustomValidity('');
        },
        
        addEvent() 
        {
            const [year, month, day] = this.newEvent.date.split('-');
            const formattedDate = `${day}.${month}.${year}`;

            this.events.push(
            {
                id: this.nextId++,
                title: this.newEvent.title,
                category: this.newEvent.category,
                location: this.newEvent.location,
                date: formattedDate,
                isFavorite: false
            });

            this.newEvent.title = '';
            this.newEvent.category = 'Музика';
            this.newEvent.location = '';
            this.newEvent.date = '';
        },

        async reloadEvents() 
        {
            this.events = this.events.filter(event => event.category !== 'Свято' || event.isFavorite);
            this.selectedEvent = null;
            await this.loadData();
        },

        async toggleFavorite(id) 
        {
            const event = this.events.find(e => e.id === id);
            if (!event) 
                return;

            const makeFavorite = !event.isFavorite;
            try 
            {
                if (makeFavorite) 
                    await addItem({ ...event, isFavorite: true });
                else 
                    await deleteItem(id);

                event.isFavorite = makeFavorite;
            } 
            catch (error) 
            {
                console.error(error);
                this.error = 'Не вдалося оновити обране.';
            }
        },

       async deleteEvent(id) 
        {
            try 
            {
                await deleteItem(id);
                this.events = this.events.filter(e => e.id !== id);
                if (this.selectedEvent && this.selectedEvent.id === id) 
                    this.selectedEvent = null;
            } 
            catch (error) 
            {
                console.error(error);
                this.error = 'Не вдалося видалити подію.';
            }
        },

        clearEvent()
        {
            if (!this.selectedEvent) 
            {
                this.error = 'Оберіть подію зі списку, щоб видалити її.';
                return;
            }
            this.error = null;
            this.deleteEvent(this.selectedEvent.id);
        },
        async refreshEvents() 
        {
            const saved = await getAllItems();
            const savedIds = saved.map(e => e.id);

            this.events.forEach(e => e.isFavorite = savedIds.includes(e.id));

            saved.forEach(item => 
            {
                if (!this.events.some(e => e.id === item.id)) 
                    this.events.push(item);
            });

            const maxId = this.events.length > 0 ? Math.max(...this.events.map(e => e.id)) : 0;
            this.nextId = maxId + 1;
        },
    }
}).mount('#app');