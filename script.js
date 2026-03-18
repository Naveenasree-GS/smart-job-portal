/* Inline toast notification helper */
function showToast(message, type = 'info', timeout = 3500) {
    const root = document.getElementById('toasts');
    if (!root) { console.log(type.toUpperCase()+':', message); return; }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerText = message;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(()=>el.remove(),300); }, timeout);
}

async function register(event) {
    if (event && event.preventDefault) event.preventDefault();
    const userEl = document.getElementById("username");
    const passEl = document.getElementById("password");
    if (!userEl || !passEl) return showToast("Form elements not found.", 'error');

    const username = userEl.value.trim();
    const password = passEl.value;
    if (!username || !password) return showToast("Please enter username and password.", 'error');

    try {
        const res = await fetch('/api/register', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password })
        });
        const body = await res.json().catch(()=>({}));
        if (res.ok) {
            if (body.token) sessionStorage.setItem('token', body.token);
            showToast('Registered successfully!', 'success');
            setTimeout(()=> window.location.href = 'login.html', 600);
        } else if (res.status === 409) {
            showToast('User already exists.', 'error');
        } else {
            showToast(body.error || 'Registration failed', 'error');
        }
    } catch (err) { showToast('Network error: ' + err.message, 'error'); }
}

async function login(event) {
    if (event && event.preventDefault) event.preventDefault();
    const userEl = document.getElementById("username");
    const passEl = document.getElementById("password");
    if (!userEl || !passEl) return showToast("Form elements not found.", 'error');

    const username = userEl.value.trim();
    const password = passEl.value;
    if (!username || !password) return showToast("Please enter username and password.", 'error');

    try {
        const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
        if (res.ok) {
            const body = await res.json().catch(()=>({}));
            const token = body.token;
            if (token) sessionStorage.setItem('token', token);
            sessionStorage.setItem('loggedUser', username);
            showToast('Login successful!', 'success');
            setTimeout(()=> window.location.href = 'dashboard.html', 600);
        } else {
            const body = await res.json().catch(()=>({}));
            showToast(body.error || 'Invalid Credentials!', 'error');
        }
    } catch (err) { showToast('Network error: ' + err.message, 'error'); }
}

const jobs = [
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer"
];

let modalJobs = [];

async function getAppliedJobIds() {
    const token = sessionStorage.getItem('token');
    if (!token) return [];
    try {
        const res = await fetch('/api/applications', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) return [];
        const apps = await res.json();
        return apps.map(a => a.job_id || a.jobId || a.job_id);
    } catch (e) { return []; }
}

document.addEventListener('DOMContentLoaded', () => {
    // If we're on the dashboard page, load jobs and applications
    const jobDiv = document.getElementById('jobs');
    if (jobDiv) {
        fetch('/api/jobs')
            .then(res => res.json())
            .then(list => renderJobsInto(jobDiv, list))
            .catch(err => { jobDiv.innerText = 'Failed to load jobs: ' + err.message; });

        // fetch my applications if token present
        const appDiv = document.getElementById('my-applications');
        if (appDiv) fetchAndRenderApplications(appDiv);
    }
});

async function renderJobsInto(container, list) {
    container.innerHTML = '';
    const appliedIds = await getAppliedJobIds();
    list.forEach(job => {
        const card = document.createElement('div');
        card.className = 'job-card';
        const title = document.createElement('h3');
        title.innerText = job.title;
        title.tabIndex = 0;
        title.style.cursor = 'pointer';
        title.addEventListener('click', () => showJobDetails(job));
        title.addEventListener('keydown', (e) => { if (e.key === 'Enter') showJobDetails(job); });
        const company = document.createElement('div'); company.style.marginBottom = '8px'; company.style.color = '#666'; company.innerText = job.company || '';
        const btn = document.createElement('button');
        btn.setAttribute('aria-label', `Apply for ${job.title}`);
        btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M5 12h14" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5l7 7-7 7" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Apply';
        btn.onclick = async () => {
            const token = sessionStorage.getItem('token');
            if (!token) return showToast('Please login to apply.', 'info');
            btn.disabled = true;
            try {
                const r = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ jobId: job.id }) });
                btn.disabled = false;
                if (r.ok) { showToast('Application submitted!', 'success'); btn.classList.add('applied'); btn.disabled = true; }
                else {
                    const b = await r.json().catch(()=>({}));
                    showToast(b.error || 'Failed to apply', 'error');
                }
            } catch (e) { btn.disabled = false; showToast('Network error: ' + e.message, 'error'); }
        };
        // set applied state if already applied
        if (appliedIds.includes(job.id)) { btn.disabled = true; btn.classList.add('applied'); btn.innerText = 'Applied'; }
        card.appendChild(title);
        card.appendChild(company);
        card.appendChild(btn);
        container.appendChild(card);
    });
}

/* --- Browse Jobs modal and fetch/render logic --- */
function showJobsModal() {
    const modal = document.getElementById('jobs-modal');
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'false');
    const close = modal.querySelector('.jobs-modal-close');
    if (close) close.focus();
}

function hideJobsModal() {
    const modal = document.getElementById('jobs-modal');
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
}

async function fetchAndRenderJobsInModal() {
    const listEl = document.getElementById('jobs-modal-list');
    if (!listEl) return;
    listEl.innerHTML = '<p>Loading jobs…</p>';
    try {
        const res = await fetch('/api/jobs');
        if (!res.ok) throw new Error('Failed to fetch jobs');
            const jobs = await res.json();
        modalJobs = jobs.slice();
        listEl.innerHTML = '';
        const appliedIds = await getAppliedJobIds();
        jobs.forEach(job => {
            const card = document.createElement('div');
            card.className = 'job-card';
            const title = document.createElement('h3'); title.innerText = job.title;
            const company = document.createElement('div'); company.style.color = '#666'; company.style.marginBottom = '8px'; company.innerText = job.company || '';
            const btn = document.createElement('button');
            btn.setAttribute('aria-label', `Apply for ${job.title}`);
            btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M5 12h14" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5l7 7-7 7" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Apply';
            btn.onclick = async () => {
                const token = sessionStorage.getItem('token');
                if (!token) return showToast('Please login to apply.', 'info');
                btn.disabled = true;
                try {
                    const r = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ jobId: job.id }) });
                    btn.disabled = false;
                    if (r.ok) { showToast('Application submitted!', 'success'); btn.classList.add('applied'); btn.disabled = true; }
                    else {
                        const b = await r.json().catch(()=>({}));
                        showToast(b.error || 'Failed to apply', 'error');
                    }
                } catch (e) { btn.disabled = false; showToast('Network error: ' + e.message, 'error'); }
            };
            title.tabIndex = 0;
            title.style.cursor = 'pointer';
            title.addEventListener('click', () => showJobDetails(job));
            title.addEventListener('keydown', (e) => { if (e.key === 'Enter') showJobDetails(job); });
            card.appendChild(title);
            card.appendChild(company);
            card.appendChild(btn);
            listEl.appendChild(card);
        });
        showJobsModal();

        // wire up search in modal
        const search = document.getElementById('jobs-search');
        if (search) {
            let t = 0;
            search.value = '';
            search.oninput = (e) => {
                clearTimeout(t);
                t = setTimeout(() => {
                    const q = e.target.value.trim().toLowerCase();
                    filterModalJobs(q);
                }, 180);
            };
        }
    } catch (err) {
        listEl.innerHTML = '<p>Unable to load jobs.</p>';
        console.error(err);
    }
}

async function filterModalJobs(query) {
    const listEl = document.getElementById('jobs-modal-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    const rows = modalJobs.filter(j => (j.title || '').toLowerCase().includes(query) || (j.company||'').toLowerCase().includes(query));
    if (rows.length === 0) { listEl.innerHTML = '<p>No jobs found.</p>'; return; }
    const appliedIds = await getAppliedJobIds();
    rows.forEach(job => {
        const card = document.createElement('div'); card.className = 'job-card';
        const title = document.createElement('h3'); title.innerText = job.title; title.tabIndex = 0; title.style.cursor = 'pointer'; title.addEventListener('click', ()=>showJobDetails(job)); title.addEventListener('keydown',(e)=>{ if(e.key==='Enter') showJobDetails(job); });
        const company = document.createElement('div'); company.style.color='#666'; company.style.marginBottom='8px'; company.innerText = job.company||'';
        const btn = document.createElement('button'); btn.setAttribute('aria-label', `Apply for ${job.title}`); btn.innerHTML = 'Apply';
        btn.onclick = async ()=>{ const token = sessionStorage.getItem('token'); if(!token) return showToast('Please login to apply.', 'info'); btn.disabled=true; try{ const r=await fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+token},body:JSON.stringify({jobId:job.id})}); btn.disabled=false; if(r.ok){ showToast('Application submitted!', 'success'); btn.classList.add('applied'); btn.disabled=true;} else r.json().then(b=>showToast(b.error||'Failed to apply','error')); }catch(e){btn.disabled=false;showToast('Network error: '+e.message,'error');} };
        if (appliedIds.includes(job.id)) { btn.disabled = true; btn.classList.add('applied'); btn.innerText = 'Applied'; }
        card.appendChild(title); card.appendChild(company); card.appendChild(btn); listEl.appendChild(card);
    });
}

// Wire up Browse Jobs buttons and modal close
document.addEventListener('click', (e) => {
    if (e.target.matches('.browse-jobs')) {
        fetchAndRenderJobsInModal();
    }
    if (e.target.matches('.jobs-modal-close')) hideJobsModal();
});

// Close modal on Escape
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideJobsModal();
});

/* Job details modal */
function showJobDetails(job) {
    const modal = document.getElementById('job-details-modal');
    if (!modal) return;
    document.getElementById('job-details-title').innerText = job.title || '';
    document.getElementById('job-details-company').innerText = job.company || '';
    document.getElementById('job-details-desc').innerText = job.description || 'No description provided.';
    const applyBtn = document.getElementById('job-details-apply');
    applyBtn.onclick = async () => {
        const token = sessionStorage.getItem('token');
        if (!token) return showToast('Please login to apply.', 'info');
        applyBtn.disabled = true;
        try {
            const r = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ jobId: job.id }) });
            applyBtn.disabled = false;
            if (r.ok) { showToast('Application submitted!', 'success'); hideJobDetails(); }
            else { const b = await r.json().catch(()=>({})); showToast(b.error || 'Failed to apply', 'error'); }
        } catch (e) { applyBtn.disabled = false; showToast('Network error: ' + e.message, 'error'); }
    };
    modal.setAttribute('aria-hidden', 'false');
}

function hideJobDetails() { const modal = document.getElementById('job-details-modal'); if (!modal) return; modal.setAttribute('aria-hidden','true'); }

// Close job details via close buttons
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#job-details-modal .jobs-modal-close')) hideJobDetails(); });

// Fetch and render user's applications on dashboard
async function fetchAndRenderApplications(container) {
    const token = sessionStorage.getItem('token');
    if (!token) { container.innerHTML = '<p>Please log in to see your applications.</p>'; return; }
    container.innerHTML = '<p>Loading applications…</p>';
    try {
        const res = await fetch('/api/applications', { headers: { 'Authorization': 'Bearer ' + token } });
        if (!res.ok) throw new Error('Failed to fetch');
        const apps = await res.json();
        container.innerHTML = '';
        if (!apps.length) container.innerHTML = '<p>No applications yet.</p>';
        apps.forEach(a => {
            const card = document.createElement('div'); card.className = 'application-card';
            const title = document.createElement('div'); title.innerText = a.title; title.style.fontWeight = '600';
            const meta = document.createElement('small'); meta.innerText = `${a.company || ''} • Applied ${new Date(a.applied_at).toLocaleString()}`;
            card.appendChild(title); card.appendChild(meta); container.appendChild(card);
        });
    } catch (e) { container.innerHTML = '<p>Unable to load applications.</p>'; console.error(e); }
}