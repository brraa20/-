const data = window.TalalaAssessmentData;
const backend = window.TalalaBackend;
const statusMessage = document.createElement('p');
statusMessage.id = 'dashboard-status';
statusMessage.setAttribute('role', 'status');
document.querySelector('.dashboard-top').after(statusMessage);

const panelPermissions = {
    reports: 'reports',
    analytics: 'analytics',
    questions: 'questions',
    interventions: 'interventions',
    support: 'support',
    permissions: 'manage_teachers',
    settings: 'owner',
    account: 'owner'
};

const permissionLabels = {
    reports: 'ط§ظ„طھظ‚ط§ط±ظٹط±',
    analytics: 'ط§ظ„طھط­ظ„ظٹظ„ط§طھ',
    questions: 'ط¥ط¯ط§ط±ط© ط§ظ„ط£ط³ط¦ظ„ط©',
    interventions: 'ط§ظ„طھط¯ط®ظ„ ظˆط§ظ„ط´ط±ط­',
    support: 'ط§ظ„ط¯ط¹ظ… ظˆط§ظ„ظ…ط³ط§ظ†ط¯ط©',
    manage_teachers: 'ط¥ط¯ط§ط±ط© ط§ظ„ظ…ط¹ظ„ظ…ظٹظ†'
};

let profile;
const gradeNames = [
    'ط§ظ„ط£ظˆظ„ ط§ظ„ط§ط¨طھط¯ط§ط¦ظٹ', 'ط§ظ„ط«ط§ظ†ظٹ ط§ظ„ط§ط¨طھط¯ط§ط¦ظٹ', 'ط§ظ„ط«ط§ظ„ط« ط§ظ„ط§ط¨طھط¯ط§ط¦ظٹ',
    'ط§ظ„ط±ط§ط¨ط¹ ط§ظ„ط§ط¨طھط¯ط§ط¦ظٹ', 'ط§ظ„ط®ط§ظ…ط³ ط§ظ„ط§ط¨طھط¯ط§ط¦ظٹ', 'ط§ظ„ط³ط§ط¯ط³ ط§ظ„ط§ط¨طھط¯ط§ط¦ظٹ',
    'ط§ظ„ط£ظˆظ„ ط§ظ„ظ…طھظˆط³ط·', 'ط§ظ„ط«ط§ظ†ظٹ ط§ظ„ظ…طھظˆط³ط·', 'ط§ظ„ط«ط§ظ„ط« ط§ظ„ظ…طھظˆط³ط·'
];
let questions = structuredClone(data.questions);
let interventions = data.skills.map((skill) => ({
    skill: skill.id,
    title: skill.name,
    content: `طھط¯ط±ظٹط¨ ظ…ظ‚طھط±ط­ ط¹ظ„ظ‰ ظ…ظ‡ط§ط±ط© ${skill.name}: ط§ظ‚ط±ط£ ط§ظ„ظ†طµ ط¨طھظ…ط¹ظ†طŒ ظˆط­ط¯ط¯ ط§ظ„ط£ط¯ظ„ط©طŒ ظˆط¯ظˆظ‘ظ† ط§ظ„ظ…ط¹ظ†ظ‰ ظ‚ط¨ظ„ ط§ط®طھظٹط§ط± ط§ظ„ط¥ط¬ط§ط¨ط©.`,
    source: 'ظ…ظ†طµط© ط·ظ„ط§ظ‚ط©'
}));
let reports = [];
let tickets = [];
let teachers = [];
let settings = { name: 'ظ…ظ†طµط© ط·ظ„ط§ظ‚ط©', school: '', format: 'pdf', language: 'ar', showDetails: true, allowSupport: true };
let editingQuestion = null;

function showStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.className = isError ? 'error' : '';
}

function rowsOrEmpty(value, label) {
    if (Array.isArray(value)) return value;
    const error = new TypeError(`The backend returned an invalid list for ${label}.`);
    console.error(error);
    showStatus(`طھط¹ط°ط± طھط­ظ…ظٹظ„ ظ‚ط§ط¦ظ…ط© ${label}ط› طھظ… ط¹ط±ط¶ ط¨ظ‚ظٹط© ظ„ظˆط­ط© ط§ظ„ظ…ط¹ظ„ظ….`, true);
    return [];
}

function validRows(value, label) {
    const rows = rowsOrEmpty(value, label);
    const valid = rows.filter((row) => row && typeof row === 'object' && !Array.isArray(row));
    if (valid.length !== rows.length) {
        const error = new TypeError(`The backend returned invalid entries for ${label}.`);
        console.error(error);
        showStatus(`طھط­طھظˆظٹ ظ‚ط§ط¦ظ…ط© ${label} ط¹ظ„ظ‰ ط¨ظٹط§ظ†ط§طھ ط؛ظٹط± طµط§ظ„ط­ط©ط› طھظ… طھط¬ط§ظˆط² ط§ظ„ط¹ظ†ط§طµط± ط§ظ„طھط§ظ„ظپط©.`, true);
    }
    return valid;
}

function escapeHtml(value) {
    const element = document.createElement('div');
    element.textContent = value ?? '';
    return element.innerHTML;
}

function processStepsSummary(steps = []) {
    return steps.filter((step) => step && typeof step === 'object').map((step) => {
        const results = Array.isArray(step.results)
            ? step.results.filter(Boolean).map((result) => `${result.name}: ${result.percent}%`).join('طŒ ')
            : '';
        const skills = Array.isArray(step.skills)
            ? step.skills.filter(Boolean).map((skill) => typeof skill === 'string' ? skill : skill.name).join('طŒ ')
            : '';
        const details = results || skills;
        return `- ${step.step}${step.round ? ` (ط§ظ„ط¬ظˆظ„ط© ${step.round})` : ''}${details ? `: ${details}` : ''}`;
    }).join('\n');
}

function setPanel(panelName) {
    if (!canAccessPanel(panelName)) return;
    document.querySelectorAll('.dashboard-tab').forEach((button) => {
        const active = button.dataset.panel === panelName;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('.dashboard-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `panel-${panelName}`);
    });
}

function can(permission) {
    if (profile.role === 'owner') return true;
    return Array.isArray(profile.permissions) && profile.permissions.includes(permission);
}

function canAccessPanel(panelName) {
    const permission = panelPermissions[panelName];
    if (!permission) return false;
    return permission === 'owner' ? profile.role === 'owner' : can(permission);
}

function normalizeInterventionContent(value) {
    if (Array.isArray(value)) return value;
    if (!value || !Array.isArray(value.rows)) return null;

    const skillIds = new Map([
        ['ط§ظ„ظپظ‡ظ… ط§ظ„ط­ط±ظپظٹ', 'literal'],
        ['ط§ظ„ظپظ‡ظ… ط§ظ„ط§ط³طھط¯ظ„ط§ظ„ظٹ', 'inferential'],
        ['ط§ظ„ظ…ط¹ظ†ظ‰ ط§ظ„ط³ظٹط§ظ‚ظٹ', 'vocab'],
        ['ط§ظ„ظ…ظپط±ط¯ط§طھ', 'vocab'],
        ['ط¨ظ†ظٹط© ط§ظ„ظ†طµ', 'structure'],
        ['ط§ظ„طھظپظƒظٹط± ط§ظ„ظ†ط§ظ‚ط¯', 'critical']
    ]);

    const normalized = value.rows.map((row, index) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
        const skillLabel = String(row['ط§ظ„ظ…ظ‡ط§ط±ط©'] || '').trim();
        const skill = [...skillIds.entries()].find(([label]) => skillLabel.includes(label))?.[1]
            || data.skills[index]?.id
            || 'literal';
        const title = String(row['ط§ظ„ظ‚ط³ظ…'] || row['ط§ظ„ظ…ظ‡ط§ط±ط©'] || '').trim();
        const content = String(row['ط§ظ„طھظˆط¶ظٹط­'] || row['ط§ظ„ظ…ط­طھظˆظ‰'] || '').trim();
        if (!title || !content) return null;
        return {
            skill,
            title,
            content,
            source: String(row['ط§ظ„طµظپط­ط©'] || 'ظ…ط­طھظˆظ‰ ط§ظ„ظ…ظ†طµط©').trim()
        };
    }).filter(Boolean);

    return normalized.length ? normalized : null;
}

function normalizeQuestionContent(value) {
    if (!value || !Array.isArray(value.rows)) return null;

    const result = { diagnostic: [], intervention: [], final: [] };
    const skillIds = [
        ['ط§ظ„ظپظ‡ظ… ط§ظ„ط­ط±ظپظٹ', 'literal'],
        ['ط§ظ„ظپظ‡ظ… ط§ظ„ط§ط³طھط¯ظ„ط§ظ„ظٹ', 'inferential'],
        ['ط§ظ„ظ…ط¹ظ†ظ‰ ط§ظ„ط³ظٹط§ظ‚ظٹ', 'vocab'],
        ['ط§ظ„ظ…ظپط±ط¯ط§طھ', 'vocab'],
        ['ط¨ظ†ظٹط© ط§ظ„ظ†طµ', 'structure'],
        ['ط§ظ„طھظپظƒظٹط± ط§ظ„ظ†ط§ظ‚ط¯', 'critical']
    ];

    value.rows.forEach((row) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) return;
        if (String(row['ط§ظ„ظ†ظˆط¹'] || '').trim() !== 'ط³ط¤ط§ظ„') return;

        const text = String(row['ط§ظ„ظ…ط­طھظˆظ‰'] || '').trim();
        const choices = ['ط§ظ„ط®ظٹط§ط± 1', 'ط§ظ„ط®ظٹط§ط± 2', 'ط§ظ„ط®ظٹط§ط± 3', 'ط§ظ„ط®ظٹط§ط± 4']
            .map((key) => String(row[key] || '').trim())
            .filter(Boolean);
        if (!text || choices.length !== 4) return;

        const skillLabel = String(row['ط§ظ„ظ…ظ‡ط§ط±ط©'] || '').trim();
        const skill = skillIds.find(([label]) => skillLabel.includes(label))?.[1]
            || 'literal';
        const answer = Number.parseInt(String(row['ط±ظ‚ظ… ط§ظ„ط¥ط¬ط§ط¨ط© (0-3)'] || '0'), 10);
        if (!Number.isInteger(answer) || answer < 0 || answer > 3) return;

        const difficultyValue = Number.parseInt(String(row['ظ…ط³طھظˆظ‰ ط§ظ„طµط¹ظˆط¨ط©'] || '1'), 10);
        const difficulty = Number.isInteger(difficultyValue) && difficultyValue >= 1 && difficultyValue <= 3
            ? difficultyValue
            : 1;
        const section = String(row['ط§ظ„ظ‚ط³ظ…'] || '').trim();
        const stage = section.includes('ظ†ظ‡ط§ط¦ظٹ') || section.includes('ط´ط§ظ…ظ„') || section.includes('ط¥ط¹ط§ط¯ط©')
            ? 'final'
            : section.includes('طھط¯ط®ظ„') || section.includes('طھط·ط¨ظٹظ‚')
                ? 'intervention'
                : 'diagnostic';

        result[stage].push({
            skill,
            difficulty,
            text,
            choices,
            answer,
            explanation: String(row['ط§ظ„طھظˆط¶ظٹط­'] || '').trim(),
            passage: String(row['ظ†طµ ط§ظ„ظ‚ط±ط§ط،ط©'] || '').trim()
        });
    });

    return ['diagnostic', 'intervention', 'final'].some((stage) => result[stage].length)
        ? result
        : null;
}

async function loadContentOrDefault(key, fallback, isValid = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)) {
    const saved = await backend.loadContent(key);
    if (key === 'questions') {
        const normalized = normalizeQuestionContent(saved);
        if (normalized) return normalized;
    }
    if (key === 'interventions') {
        const normalized = normalizeInterventionContent(saved);
        if (normalized) return normalized;
    }
    if (isValid(saved)) return saved;
    if (saved !== null) {
        const error = new TypeError(`The backend returned invalid content for ${key}.`);
        console.error(error);
        showStatus(`طھط¹ط°ط± طھط­ظ…ظٹظ„ ظ…ط­طھظˆظ‰ ${key} ط§ظ„ظ…ط­ظپظˆط¸ط› ط§ط³طھظڈط®ط¯ظ…طھ ط§ظ„ط¨ظٹط§ظ†ط§طھ ط§ظ„ط§ظپطھط±ط§ط¶ظٹط© ظ…ط¤ظ‚طھظ‹ط§.`, true);
        return fallback;
    }
    if (profile.role === 'owner') await backend.saveContent(key, fallback);
    return fallback;
}

function renderReports() {
    const query = document.querySelector('#student-search').value.trim();
    const grade = document.querySelector('#grade-filter').value;
    const filtered = reports.filter((report) =>
        (!query || report.student_name.includes(query))
        && (!grade || report.grade === grade));
    document.querySelector('#tested-count').textContent =
        filtered.length ? `${filtered.length} ط·ط§ظ„ط¨/ط©` : 'ظ„ط§ طھظˆط¬ط¯ ظ†طھط§ط¦ط¬';
    document.querySelector('#student-report-list').innerHTML = filtered.length
        ? filtered.map((report) => `
            <tr>
                <td>${escapeHtml(report.student_name)}</td><td>${escapeHtml(report.grade)}</td>
                <td>${report.attempts}</td><td>${Number.isFinite(report.percent) ? `${report.percent}%` : 'â€”'}</td>
                <td>${report.in_progress
                    ? `ظ‚ظٹط¯ ط§ظ„طھظ†ظپظٹط° â€¢ ${escapeHtml(report.stage_label)} (${report.progress_percent}%)${report.total_questions ? ` â€¢ ط§ظ„ط³ط¤ط§ظ„ ${report.current_question} ظ…ظ† ${report.total_questions}` : ''}`
                    : escapeHtml(report.progress)}</td>
                <td>${escapeHtml(formatTrainingDuration(report.trained_seconds))}</td><td>${escapeHtml(report.date)}</td>
                <td class="report-actions-cell">
                    <button type="button" class="secondary-button" data-preview-report="${escapeHtml(report.id || report.session_id)}">ظ…ط¹ط§ظٹظ†ط© ظˆط·ط¨ط§ط¹ط©</button>
                    ${report.id ? `<button type="button" class="danger-button" data-delete-report="${escapeHtml(report.id)}">ط­ط°ظپ ط§ظ„ظ†طھط§ط¦ط¬</button>` : ''}
                </td>
            </tr>`).join('')
        : '<tr><td colspan="8" class="empty-state">ظ„ط§ طھظˆط¬ط¯ ظ†طھط§ط¦ط¬ ظ…ط·ط§ط¨ظ‚ط©.</td></tr>';
}

function formatTrainingDuration(seconds) {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    if (safeSeconds < 60) return safeSeconds ? 'ط£ظ‚ظ„ ظ…ظ† ط¯ظ‚ظٹظ‚ط©' : 'ط؛ظٹط± ظ…ط³ط¬ظ„ط©';
    const minutes = Math.floor(safeSeconds / 60);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours) return `${hours} ط³ط§ط¹ط©${remainingMinutes ? ` ظˆ${remainingMinutes} ط¯ظ‚ظٹظ‚ط©` : ''}`;
    if (minutes === 1) return 'ط¯ظ‚ظٹظ‚ط© ظˆط§ط­ط¯ط©';
    if (minutes === 2) return 'ط¯ظ‚ظٹظ‚طھط§ظ†';
    return `${minutes} ط¯ظ‚ظٹظ‚ط©`;
}

function latestSkillResults(attempt) {
    const steps = Array.isArray(attempt.process_steps) ? attempt.process_steps : [];
    const step = [...steps].reverse().find((item) =>
        item && (Array.isArray(item.results) || Array.isArray(item.skills)));
    if (Array.isArray(step?.results)) return step.results;
    if (Array.isArray(step?.skills)) return step.skills;
    return [];
}

function buildSkillSnapshot(attempt) {
    const results = latestSkillResults(attempt);
    return results.map((item) => ({
        name: item.name || item.skill || 'ظ…ظ‡ط§ط±ط©',
        percent: Math.min(100, Math.max(0, Number(item.percent) || 0))
    }));
}

async function loadStudentReports() {
    const [attemptsResult, progressEntriesResult] = await Promise.all([
        backend.loadAttempts(),
        backend.loadStudentProgress()
    ]);
    const attempts = validRows(attemptsResult, 'ظ†طھط§ط¦ط¬ ط§ظ„ط·ظ„ط§ط¨');
    const progressEntries = validRows(progressEntriesResult, 'طھظ‚ط¯ظ… ط§ظ„ط·ظ„ط§ط¨');
    const grouped = new Map();
    attempts.forEach((attempt) => {
        const key = `${attempt.student_name}\u0000${attempt.grade}`;
        if (!grouped.has(key)) {
            grouped.set(key, {
                id: attempt.id,
                session_id: null,
                student_name: attempt.student_name,
                grade: attempt.grade,
                attempts: 0,
                percent: Number(attempt.percent),
                diagnostic_percent: Number(attempt.diagnostic_percent),
                progress: attempt.progress,
                weak_skills: Array.isArray(attempt.weak_skills) ? attempt.weak_skills : [],
                process_steps: Array.isArray(attempt.process_steps) ? attempt.process_steps : [],
                trained_seconds: Number(attempt.duration_seconds) || 0,
                current_stage: 'completed',
                stage_label: 'ط§ظƒطھظ…ظ„ ط§ظ„ط§ط®طھط¨ط§ط±',
                progress_percent: 100,
                current_question: 0,
                total_questions: 0,
                in_progress: false,
                last_attempt_at: attempt.created_at,
                date: attempt.created_at.slice(0, 10),
                attemptHistory: []
            });
        }
        const report = grouped.get(key);
        report.attempts += 1;
        report.attemptHistory.push({
            date: attempt.created_at,
            percent: Number(attempt.percent),
            diagnosticPercent: Number(attempt.diagnostic_percent),
            weakSkills: Array.isArray(attempt.weak_skills) ? attempt.weak_skills : [],
            skillResults: buildSkillSnapshot(attempt)
        });
    });
    grouped.forEach((report) => {
        report.attemptHistory.sort((first, second) => Date.parse(first.date) - Date.parse(second.date));
        report.firstAttempt = report.attemptHistory[0] || null;
        report.latestAttempt = report.attemptHistory[report.attemptHistory.length - 1] || null;
        report.improvement = report.firstAttempt && report.latestAttempt
            ? Math.round(report.latestAttempt.percent - report.firstAttempt.percent)
            : 0;
    });

    progressEntries.forEach((entry) => {
        const key = `${entry.student_name}\u0000${entry.grade}`;
        const report = grouped.get(key);
        if (report && Date.parse(entry.updated_at) <= Date.parse(report.last_attempt_at)) return;
        const latest = report || {
            id: null,
            attempts: 0,
            diagnostic_percent: null,
            weak_skills: [],
            student_name: entry.student_name,
            grade: entry.grade
        };
        Object.assign(latest, {
            session_id: entry.session_id,
            percent: null,
            progress: 'ظ‚ظٹط¯ ط§ظ„طھظ†ظپظٹط°',
            process_steps: Array.isArray(entry.process_steps) ? entry.process_steps : [],
            trained_seconds: Number(entry.trained_seconds) || 0,
            current_stage: entry.stage,
            stage_label: entry.stage_label,
            progress_percent: Number(entry.progress_percent) || 0,
            current_question: Number(entry.current_question) || 0,
            total_questions: Number(entry.total_questions) || 0,
            in_progress: true,
            last_attempt_at: entry.updated_at,
            date: entry.updated_at.slice(0, 10)
        });
        grouped.set(key, latest);
    });
    return [...grouped.values()];
}

function renderAnalytics(summary = null) {
    const completedReports = reports.filter((report) => !report.in_progress && Number.isFinite(report.percent));
    const studentCount = summary?.student_count ?? completedReports.length;
    const average = summary?.average_percent ?? (completedReports.length
        ? Math.round(completedReports.reduce((sum, report) => sum + report.percent, 0) / completedReports.length)
        : 0);
    const diagnosticAverage = summary?.diagnostic_average ?? (completedReports.length
        ? Math.round(completedReports.reduce((sum, report) => sum + (Number(report.diagnostic_percent) || 0), 0) / completedReports.length)
        : 0);
    const highest = summary?.highest_percent ?? (completedReports.length ? Math.max(...completedReports.map((report) => report.percent)) : 0);
    const totalAttempts = summary?.total_attempts
        ?? completedReports.reduce((sum, report) => sum + report.attempts, 0);
    document.querySelector('#analytics-metrics').innerHTML = `
        <article class="metric-card"><strong>${studentCount}</strong><span>ط¹ط¯ط¯ ط§ظ„ظ…ط®طھط¨ط±ظٹظ†</span></article>
        <article class="metric-card"><strong>${average}%</strong><span>ط§ظ„ظ…طھظˆط³ط· ط§ظ„ط¹ط§ظ…</span></article>
        <article class="metric-card"><strong>${highest}%</strong><span>ط£ط¹ظ„ظ‰ ظ…ط³طھظˆظ‰ ط¥طھظ‚ط§ظ†</span></article>
        <article class="metric-card"><strong>${totalAttempts}</strong><span>ط¥ط¬ظ…ط§ظ„ظٹ ط§ظ„ظ…ط­ط§ظˆظ„ط§طھ</span></article>`;
    document.querySelector('#progress-chart').innerHTML = studentCount
        ? chartMarkup([['ط§ظ„طھط´ط®ظٹطµظٹ', diagnosticAverage], ['ط§ظ„ط´ط§ظ…ظ„', average]], '%')
        : '<p class="empty-state">ط³طھط¸ظ‡ط± ط§ظ„ظ…ظ‚ط§ط±ظ†ط© ط¨ط¹ط¯ ط¥ظƒظ…ط§ظ„ ط£ظˆظ„ ط§ط®طھط¨ط§ط±.</p>';
    const weakSkills = Array.isArray(summary?.weak_skills)
        ? validRows(summary.weak_skills, 'طھط­ظ„ظٹظ„ ط§ظ„ظ…ظ‡ط§ط±ط§طھ').map(({ skill, count }) => [skill, count])
        : (() => {
            if (summary?.weak_skills != null) validRows(summary.weak_skills, 'طھط­ظ„ظٹظ„ ط§ظ„ظ…ظ‡ط§ط±ط§طھ');
            const frequency = {};
            completedReports.forEach((report) => (Array.isArray(report.weak_skills) ? report.weak_skills : []).forEach((skill) => {
                frequency[skill] = (frequency[skill] || 0) + 1;
            }));
            return Object.entries(frequency);
        })();
    document.querySelector('#skills-chart').innerHTML = weakSkills.length
        ? chartMarkup(weakSkills, ' ط·ط§ظ„ط¨/ط©')
        : '<p class="empty-state">ظ„ط§ طھظˆط¬ط¯ ظ…ظ‡ط§ط±ط§طھ طھط­طھط§ط¬ ط¥ظ„ظ‰ ط¯ط¹ظ… ظ…ط³ط¬ظ„ط© ط¨ط¹ط¯.</p>';
}

function chartMarkup(items, suffix) {
    const maxValue = Math.max(1, ...items.map(([, value]) => value));
    return items.map(([label, value]) => `
        <div class="bar-column"><strong>${value}${suffix}</strong>
        <i style="height:${Math.max(4, (value / maxValue) * 100)}%"></i>
        <span>${escapeHtml(label)}</span></div>`).join('');
}

function renderQuestions() {
    const stage = document.querySelector('#question-stage').value;
    const query = document.querySelector('#question-search').value.trim();
    const visible = questions[stage].filter((question) => question.text.includes(query));
    const list = document.querySelector('#question-list');
    list.innerHTML = visible.length ? visible.map((question) => {
        const index = questions[stage].indexOf(question);
        const skill = data.skills.find((item) => item.id === question.skill);
        return `<article class="data-card"><div class="card-title-row"><div>
            <strong>${escapeHtml(question.text)}</strong>
            <div class="meta-row"><span class="meta-tag">${escapeHtml(skill?.name || question.skill)}</span>
            <span class="meta-tag">${escapeHtml(question.creator || 'ط§ظ„ط£ط³ط¦ظ„ط© ط§ظ„ط£ط³ط§ط³ظٹط©')}</span></div>
            </div><div class="card-actions">
            <button type="button" class="secondary-button" data-edit-question="${index}">طھط¹ط¯ظٹظ„</button>
            <button type="button" class="danger-button" data-delete-question="${index}">ط­ط°ظپ</button>
            </div></div><ol>${question.choices.map((choice, number) => `
                <li>${number === question.answer ? '<strong>ط§ظ„ط¥ط¬ط§ط¨ط© ط§ظ„طµط­ظٹط­ط©: ' : ''}${escapeHtml(choice)}${number === question.answer ? '</strong>' : ''}</li>`).join('')}
            </ol></article>`;
    }).join('') : '<p class="empty-state">ظ„ط§ طھظˆط¬ط¯ ط£ط³ط¦ظ„ط© ظ…ط·ط§ط¨ظ‚ط©.</p>';
}

function openQuestionEditor(index = null) {
    editingQuestion = index;
    const skillSelect = document.querySelector('#question-skill');
    const question = index === null
        ? { text: '', choices: ['', '', '', ''], skill: skillSelect.value, difficulty: 2, answer: 0, explanation: '', passage: '' }
        : questions[document.querySelector('#question-stage').value][index];
    document.querySelector('#question-text').value = question.text;
    [0, 1, 2, 3].forEach((number) => {
        document.querySelector(`#choice-${number}`).value = question.choices[number] || '';
    });
    skillSelect.value = question.skill;
    document.querySelector('#question-difficulty').value = question.difficulty || 2;
    document.querySelector('#answer-index').value = question.answer;
    document.querySelector('#question-explanation').value = question.explanation || '';
    document.querySelector('#question-passage').value = question.passage || '';
    document.querySelector('#question-editor').classList.add('open');
    document.querySelector('#question-text').focus();
}

async function saveQuestions() {
    await backend.saveContent('questions', questions);
    renderQuestions();
    showStatus('طھظ… ط­ظپط¸ ط¨ظ†ظƒ ط§ظ„ط£ط³ط¦ظ„ط© ط§ظ„ظ…ط´طھط±ظƒ.');
}

function renderInterventions() {
    document.querySelector('#intervention-list').innerHTML = interventions.map((item, index) => `
        <article class="data-card"><strong>${escapeHtml(item.title)}</strong>
        <textarea class="reply-area" data-intervention-content="${index}">${escapeHtml(item.content)}</textarea>
        </article>`).join('');
}

function renderSupport() {
    document.querySelector('#support-tickets').innerHTML = tickets.length ? tickets.map((ticket) => `
        <article class="data-card" data-ticket="${ticket.ticket_code}">
            <div class="card-title-row"><div><strong>${escapeHtml(ticket.full_name)}</strong>
                <div class="meta-row"><span class="meta-tag">${escapeHtml(ticket.request_type)}</span>
                <span class="meta-tag">TL-${escapeHtml(String(ticket.ticket_number ?? ticket.ticket_code).padStart(5, '0'))}</span></div></div>
                <select class="status-select" data-support-status>
                    ${['ط¨ط§ظ†طھط¸ط§ط± ط§ظ„ط±ط¯', 'ظ‚ظٹط¯ ط§ظ„ظ…ط¹ط§ظ„ط¬ط©', 'طھظ… ط§ظ„ط±ط¯'].map((status) =>
                        `<option${ticket.status === status ? ' selected' : ''}>${status}</option>`).join('')}
                </select>
            </div>
            <p><strong>${escapeHtml(ticket.subject)}</strong></p><p>${escapeHtml(ticket.details)}</p>
            <textarea class="reply-area" data-support-reply placeholder="ط±ط¯ ط§ظ„ط¯ط¹ظ…">${escapeHtml(ticket.reply)}</textarea>
            <div class="card-actions"><button type="button" class="primary-button" data-save-support>إرسال الرد</button>
            <button type="button" class="danger-button" data-delete-support>ط­ط°ظپ</button></div>
        </article>`).join('') : '<p class="empty-state">ظ„ط§ طھظˆط¬ط¯ ط·ظ„ط¨ط§طھ ط¯ط¹ظ….</p>';
}

function renderTeachers() {
    document.querySelector('#teacher-list').innerHTML = teachers.length ? teachers
        .filter((teacher) => teacher.role !== 'owner')
        .map((teacher) => `<article class="data-card" data-teacher-card="${escapeHtml(teacher.id)}">
            <strong>${escapeHtml(teacher.display_name || (teacher.role === 'school_manager' ? 'ظ…ط¯ظٹط±/ط© ظ…ط¯ط±ط³ط©' : 'ظ…ط¹ظ„ظ…/ط©'))}</strong>
            <p>${escapeHtml(teacher.email)}</p>
            ${profile.role === 'owner' ? `<label>ط§ظ„ط¯ظˆط±<select data-edit-role>
                <option value="teacher"${teacher.role === 'teacher' ? ' selected' : ''}>ظ…ط¹ظ„ظ…/ط©</option>
                <option value="school_manager"${teacher.role === 'school_manager' ? ' selected' : ''}>ظ…ط¯ظٹط±/ط© ظ…ط¯ط±ط³ط©</option>
            </select></label>` : `<p>ط§ظ„ط¯ظˆط±: ${teacher.role === 'school_manager' ? 'ظ…ط¯ظٹط±/ط© ظ…ط¯ط±ط³ط©' : 'ظ…ط¹ظ„ظ…/ط©'}</p>`}
            <p>ط§ظ„ظ…ط¯ط±ط³ط©: ${escapeHtml(teacher.school_name || 'ط؛ظٹط± ظ…ط­ط¯ط¯ط©')}</p>
            <p>ط§ظ„طµظپظˆظپ: ${escapeHtml((Array.isArray(teacher.assigned_grades) ? teacher.assigned_grades : []).join('طŒ ') || 'ط؛ظٹط± ظ…ط­ط¯ط¯ط©')}</p>
            <div class="meta-row"><span class="meta-tag">${
                !teacher.invitation_accepted ? 'ط¨ط§ظ†طھط¸ط§ط± ظ‚ط¨ظˆظ„ ط§ظ„ط¯ط¹ظˆط©'
                    : teacher.active ? 'ظ†ط´ط·' : 'ط؛ظٹط± ظ†ط´ط·'
            }</span>
            ${(['reports', 'analytics', 'questions', 'interventions', 'support', ...(profile.role === 'owner' || teacher.role === 'school_manager' ? ['manage_teachers'] : [])]
                .filter((permission) => profile.role === 'owner' || (Array.isArray(profile.permissions) && profile.permissions.includes(permission) && permission !== 'manage_teachers'))
                .map((permission) => `<label${permission === 'manage_teachers' && teacher.role !== 'school_manager' ? ' class="hidden" style="display:none"' : ''}><input type="checkbox" data-edit-permission value="${permission}" ${Array.isArray(teacher.permissions) && teacher.permissions.includes(permission) ? 'checked' : ''} ${permission === 'manage_teachers' ? profile.role === 'owner' ? '' : 'disabled' : profile.role === 'owner' || teacher.role === 'teacher' ? '' : 'disabled'}>${permissionLabels[permission]}</label>`).join(''))}</div>
            <fieldset class="grade-checkboxes" data-edit-grades ${profile.role === 'owner' || teacher.role === 'teacher' ? '' : 'disabled'}>
                <legend>ط§ظ„طµظپظˆظپ ط§ظ„ظ…ط³ظ†ط¯ط©</legend>
                ${gradeNames.map((grade) => `<label><input type="checkbox" value="${escapeHtml(grade)}" ${(Array.isArray(teacher.assigned_grades) ? teacher.assigned_grades : []).includes(grade) ? 'checked' : ''}> ${escapeHtml(grade)}</label>`).join('')}
            </fieldset>
            ${profile.role === 'owner' ? `<label>ط§ظ„ظ…ط¯ط±ط³ط©<input type="text" data-edit-school value="${escapeHtml(teacher.school_name || '')}"></label>` : ''}
            <button type="button" class="primary-button" data-save-teacher="${escapeHtml(teacher.id)}" ${profile.role === 'owner' || teacher.role === 'teacher' ? '' : 'disabled'}>ط­ظپط¸ ط§ظ„طµظ„ط§ط­ظٹط§طھ ظˆط§ظ„ط¥ط³ظ†ط§ط¯</button>
            <button type="button" class="secondary-button" data-toggle-teacher="${teacher.id}" data-active="${teacher.active}" ${teacher.invitation_accepted && (profile.role === 'owner' || teacher.role === 'teacher') ? '' : 'disabled'}>
                ${!teacher.invitation_accepted ? 'ط¨ط§ظ†طھط¸ط§ط± ظ‚ط¨ظˆظ„ ط§ظ„ط¯ط¹ظˆط©' : teacher.active ? 'ط¥ظٹظ‚ط§ظپ ط§ظ„ط­ط³ط§ط¨' : 'طھظپط¹ظٹظ„ ط§ظ„ط­ط³ط§ط¨'}
            </button>
            ${profile.role === 'owner' || (profile.permissions?.includes('manage_teachers') && teacher.role === 'teacher') ? `<button type="button" class="danger-button" data-delete-teacher="${escapeHtml(teacher.id)}">ط­ط°ظپ ط§ظ„ط­ط³ط§ط¨</button>` : ''}
            ${teacher.invitation_accepted ? `<button type="button" class="secondary-button" data-reset-teacher-password="${escapeHtml(teacher.id)}">إرسال رابط إعادة تعيين كلمة المرور</button>` : ''}
            </article>`).join('')
        : '<p class="empty-state">ظ„ط§ طھظˆط¬ط¯ ط­ط³ط§ط¨ط§طھ ظ…ط¹ظ„ظ…ظٹظ†.</p>';
}

function updateTeacherInvitationForm() {
    const roleField = document.querySelector('#teacher-role');
    const schoolField = document.querySelector('#teacher-school');
    const gradeFields = [...document.querySelectorAll('#teacher-grade-options input[name="teacher-grade"]')];
    const isOwner = profile.role === 'owner';

    roleField.disabled = !isOwner;
    schoolField.readOnly = !isOwner;
    if (!isOwner) {
        roleField.value = 'teacher';
        schoolField.value = profile.school_name || '';
    }
    document.querySelectorAll('#teacher-editor input[name="permission"]').forEach((field) => {
        const allowed = isOwner
            ? field.value !== 'manage_teachers' || roleField.value === 'school_manager'
            : field.value !== 'manage_teachers' && Array.isArray(profile.permissions) && profile.permissions.includes(field.value);
        const option = field.closest('label');
        option.hidden = !allowed;
        option.classList.toggle('hidden', !allowed);
        option.style.display = allowed ? '' : 'none';
        field.disabled = !allowed;
        if (!allowed) field.checked = false;
    });
    const needsGrades = ['reports', 'analytics'].some((permission) =>
        document.querySelector(`#teacher-editor input[name="permission"][value="${permission}"]`).checked);
    document.querySelector('#teacher-grade-options').setAttribute('aria-required', String(needsGrades));
}

function parseAssignmentList(value) {
    return [...new Set(value.split(/[,طŒ]/).map((item) => item.trim()).filter(Boolean))];
}

async function initialize() {
    if (!backend.isConfigured) {
        showStatus(backend.configurationMessage, true);
        return;
    }

    try {
        profile = await backend.getProfile();
    } catch (error) {
        console.error('Unable to verify the teacher profile.', error);
        showStatus(`طھط¹ط°ط± ط§ظ„طھط­ظ‚ظ‚ ظ…ظ† طµظ„ط§ط­ظٹط§طھ ط§ظ„ط­ط³ط§ط¨: ${error.message}`, true);
        const { error: signOutError } = await backend.requireClient().auth.signOut();
        if (signOutError) console.error('Unable to sign out an unverified account.', signOutError);
        window.location.replace('teacher-login.html');
        return;
    }

    const isOwner = profile?.role === 'owner';
    const teacherHasPermission = Array.isArray(profile?.permissions)
        && ['reports', 'analytics', 'questions', 'interventions', 'support']
            .some((permission) => profile.permissions.includes(permission));
    const allowed = !!profile
        && profile.active === true
        && ['owner', 'teacher', 'school_manager'].includes(profile.role)
        && (isOwner || profile.invitation_accepted === true)
        && (isOwner || teacherHasPermission || profile.permissions?.includes('manage_teachers'));
    if (!allowed) {
        const { error: signOutError } = await backend.requireClient().auth.signOut();
        if (signOutError) console.error('Unable to sign out an unauthorized account.', signOutError);
        window.location.replace('teacher-login.html');
        return;
    }

    document.querySelector('#dashboard-account').textContent =
        `ظ…ط±ط­ط¨ظ‹ط§ ${profile.display_name || profile.email}`;
    document.querySelector('#account-name').value = profile.display_name || '';
    document.querySelector('#account-username').value = profile.email;
    document.querySelector('#account-email').value = profile.email;
    document.querySelector('#teacher-school').value = profile.school_name || '';
    updateTeacherInvitationForm();

    document.querySelectorAll('.dashboard-tab').forEach((button) => {
        const permission = panelPermissions[button.dataset.panel];
        button.hidden = permission === 'owner' ? profile.role !== 'owner' : !can(permission);
        button.addEventListener('click', () => setPanel(button.dataset.panel));
    });
    const firstTab = document.querySelector('.dashboard-tab:not([hidden])');
    if (firstTab) setPanel(firstTab.dataset.panel);

    questions = await loadContentOrDefault('questions', data.questions, (value) =>
        value && typeof value === 'object' && !Array.isArray(value)
        && ['diagnostic', 'intervention', 'final'].every((stage) => Array.isArray(value[stage])
            && value[stage].every((question) => question && typeof question.text === 'string' && Array.isArray(question.choices))));
    if (can('interventions')) {
        interventions = await loadContentOrDefault('interventions', interventions, (value) => {
            if (!Array.isArray(value)) return false;
            return value.every((item) =>
                item && typeof item === 'object' && !Array.isArray(item)
                && typeof item.skill === 'string'
                && typeof item.title === 'string'
                && typeof item.content === 'string');
        });
    }
    if (profile.role === 'owner') {
        settings = await loadContentOrDefault('settings', settings);
    }
    document.querySelector('#platform-name').value = settings.name;
    document.querySelector('#school-name').value = settings.school;
    document.querySelector('#report-format').value = settings.format;
    document.querySelector('#language-setting').value = settings.language;
    document.querySelector('#show-student-details').checked = settings.showDetails;
    document.querySelector('#allow-support').checked = settings.allowSupport;
    if (profile.role === 'owner' && !profile.school_name) {
        document.querySelector('#teacher-school').value = settings.school || '';
    }

    const skillSelect = document.querySelector('#question-skill');
    data.skills.forEach((skill) => skillSelect.add(new Option(`${skill.name} â€” ${skill.domain}`, skill.id)));
    renderQuestions();
    renderInterventions();

    if (can('reports')) {
        reports = await loadStudentReports();
        const grades = [...new Set(reports.map((report) => report.grade))];
        const gradeFilter = document.querySelector('#grade-filter');
        grades.forEach((grade) => gradeFilter.add(new Option(grade, grade)));
        renderReports();
        if (can('analytics')) renderAnalytics();
    } else if (can('analytics')) {
        renderAnalytics(await backend.loadAnalyticsSummary());
    }

    if (can('support')) {
        tickets = validRows(await backend.loadTickets(), 'ط·ظ„ط¨ط§طھ ط§ظ„ط¯ط¹ظ…');
        renderSupport();
    }
    if (can('manage_teachers')) {
        teachers = validRows(await backend.loadTeachers(), 'ط­ط³ط§ط¨ط§طھ ط§ظ„ظ…ط¹ظ„ظ…ظٹظ†');
        renderTeachers();
    }
}

document.querySelector('#logout').addEventListener('click', async () => {
    try {
        const { error } = await backend.requireClient().auth.signOut();
        if (error) throw error;
        window.location.href = 'teacher-login.html';
    } catch (error) {
        showStatus(`طھط¹ط°ط± طھط³ط¬ظٹظ„ ط§ظ„ط®ط±ظˆط¬: ${error.message}`, true);
    }
});

document.querySelector('#student-search').addEventListener('input', renderReports);
document.querySelector('#grade-filter').addEventListener('change', renderReports);
document.querySelector('#student-report-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-preview-report]');
    const report = reports.find((item) =>
        (item.id || item.session_id) === button?.dataset.previewReport);
    if (!report) return;

    const diagnosticPercent = Math.min(100, Math.max(0, Number(report.diagnostic_percent) || 0));
    const finalPercent = Math.min(100, Math.max(0, Number(report.percent) || 0));
    const weakSkills = Array.isArray(report.weak_skills) ? report.weak_skills : [];
    const steps = processStepsSummary(Array.isArray(report.process_steps) ? report.process_steps : []);
    const trainingDuration = formatTrainingDuration(report.trained_seconds);
    const stageProgress = report.in_progress
        ? `${report.progress_percent}%${report.total_questions
            ? ` â€” ط§ظ„ط³ط¤ط§ظ„ ${report.current_question} ظ…ظ† ${report.total_questions}`
            : ''}`
        : 'ط§ظƒطھظ…ظ„ ط§ظ„ط§ط®طھط¨ط§ط±';
    document.querySelector('#report-preview-content').innerHTML = `
        <header class="report-preview__identity">
            <p class="report-preview__eyebrow">ظ…ظ†طµط© ط·ظ„ط§ظ‚ط© â€¢ طھظ‚ط±ظٹط± ط§ظ„ظ‚ط±ط§ط،ط©</p>
            <h3>${escapeHtml(report.student_name)}</h3>
            <p>${escapeHtml(report.grade)} <span aria-hidden="true">â€¢</span> طھط§ط±ظٹط® ط¢ط®ط± ظ…ط­ط§ظˆظ„ط©: ${escapeHtml(report.date)}</p>
        </header>
        <section class="report-preview__metrics" aria-label="ظ…ظ„ط®طµ ط§ظ„ظ†طھظٹط¬ط©">
            <article><span>ط¹ط¯ط¯ ط§ظ„ظ…ط­ط§ظˆظ„ط§طھ</span><strong>${Number(report.attempts) || 0}</strong></article>
            <article><span>ط¢ط®ط± ظ†طھظٹط¬ط© ظ…ظƒطھظ…ظ„ط©</span><strong>${Number.isFinite(report.percent) ? `${finalPercent}%` : 'ظ„ط§ طھظˆط¬ط¯ ط¨ط¹ط¯'}</strong></article>
            <article><span>ظ…ط¯ط© ط§ظ„طھط¯ط±ظٹط¨</span><strong>${escapeHtml(trainingDuration)}</strong></article>
            <article><span>ط­ط§ظ„ط© ط§ظ„ظ…ط­ط§ظˆظ„ط©</span><strong>${report.in_progress ? 'ظ‚ظٹط¯ ط§ظ„طھظ†ظپظٹط°' : 'ظ…ظƒطھظ…ظ„ط©'}</strong></article>
        </section>
        <section class="report-preview__progress" aria-label="طھظ‚ط¯ظ… ط§ظ„ط·ط§ظ„ط¨/ط©">
            <h4>ط§ظ„طھظ‚ط¯ظ… ظˆط§ظ„ظ…ط±ط­ظ„ط© ط§ظ„ط­ط§ظ„ظٹط©</h4>
            <p><strong>ط¢ط®ط± ظ…ط±ط­ظ„ط©:</strong> ${escapeHtml(report.stage_label || 'ط؛ظٹط± ظ…ط³ط¬ظ„ط©')}</p>
            <p><strong>ط§ظ„طھظ‚ط¯ظ… ظپظٹ ط§ظ„ظ…ط±ط­ظ„ط©:</strong> ${escapeHtml(stageProgress)}</p>
            <p><strong>ظ…ط¯ط© ط§ظ„طھط¯ط±ظٹط¨ ط§ظ„ظ†ط´ط·:</strong> ${escapeHtml(trainingDuration)}</p>
            <div class="report-score__track" role="img" aria-label="ط§ظ„طھظ‚ط¯ظ… ظپظٹ ط§ظ„ظ…ط±ط­ظ„ط© ${report.in_progress ? report.progress_percent : 100}%"><i style="width:${report.in_progress ? report.progress_percent : 100}%"></i></div>
        </section>
        ${report.in_progress ? '' : `<section class="report-preview__chart" aria-labelledby="report-chart-title">
            <h4 id="report-chart-title">ظ…ظ‚ط§ط±ظ†ط© ظ†طھظٹط¬ط© ط§ظ„طھط´ط®ظٹطµ ظˆط§ظ„ط§ط®طھط¨ط§ط± ط§ظ„ط´ط§ظ…ظ„</h4>
            <div class="report-score">
                <div><span>ط§ظ„طھط´ط®ظٹطµ</span><strong>${diagnosticPercent}%</strong></div>
                <div class="report-score__track" role="img" aria-label="ظ†طھظٹط¬ط© ط§ظ„طھط´ط®ظٹطµ ${diagnosticPercent}%"><i style="width:${diagnosticPercent}%"></i></div>
            </div>
            <div class="report-score">
                <div><span>ط§ظ„ط§ط®طھط¨ط§ط± ط§ظ„ط´ط§ظ…ظ„</span><strong>${finalPercent}%</strong></div>
                <div class="report-score__track" role="img" aria-label="ظ†طھظٹط¬ط© ط§ظ„ط§ط®طھط¨ط§ط± ط§ظ„ط´ط§ظ…ظ„ ${finalPercent}%"><i style="width:${finalPercent}%"></i></div>
            </div>
        </section>`}
        ${report.in_progress ? '' : `<section class="report-preview__skills-chart" aria-label="ظ†ط³ط¨ ظ…ظ‡ط§ط±ط§طھ ط§ظ„ط·ط§ظ„ط¨/ط©">
            <h4>ط§ظ„ظ…ظ‡ط§ط±ط§طھ ط§ظ„ظ…ظƒطھط³ط¨ط© ظˆط§ظ„ظ…ظ‡ط§ط±ط§طھ ط§ظ„طھظٹ طھط­طھط§ط¬ ط¥ظ„ظ‰ طھط¹ط²ظٹط²</h4>
            ${(report.latestAttempt?.skillResults?.length ? report.latestAttempt.skillResults : data.skills.map((skill) => ({ name: skill.name, percent: 0 }))).map((skill) => {
                const firstSkill = report.firstAttempt?.skillResults?.find((item) => item.name === skill.name);
                const before = firstSkill?.percent ?? diagnosticPercent;
                const improvement = skill.percent - before;
                return `<article class="skill-progress-row">
                    <div><strong>${escapeHtml(skill.name)}</strong><span>${skill.percent}%</span></div>
                    <div class="skill-progress-track" role="img" aria-label="${escapeHtml(skill.name)} ${skill.percent}%"><i style="width:${skill.percent}%"></i></div>
                    <small>${improvement >= 0 ? 'طھط­ط³ظ†' : 'طھط±ط§ط¬ط¹'} ${Math.abs(improvement)}%</small>
                </article>`;
            }).join('')}
            <p><strong>ط§ظ„طھط­ط³ظ† ط§ظ„ظƒظ„ظٹ:</strong> ${report.improvement >= 0 ? '+' : ''}${report.improvement}%</p>
        </section>`}
        <section class="report-preview__skills">
            <h4>ظ…ظ‡ط§ط±ط§طھ طھط­طھط§ط¬ ط¥ظ„ظ‰ طھط¹ط²ظٹط²</h4>
            <p>${weakSkills.length ? weakSkills.map(escapeHtml).join('طŒ ') : 'ظ„ط§ طھظˆط¬ط¯ ظ…ظ‡ط§ط±ط§طھ ظ…ط³ط¬ظ„ط© طھط­طھط§ط¬ ط¥ظ„ظ‰ طھط¹ط²ظٹط².'}</p>
        </section>
        <section class="report-preview__steps">
            <h4>ط®ط·ظˆط§طھ ط§ظ„طھط¹ظ„ظ‘ظ… ظپظٹ ط¢ط®ط± ظ…ط­ط§ظˆظ„ط©</h4>
            <pre>${escapeHtml(steps || 'ظ„ط§ طھطھظˆظپط± طھظپط§طµظٹظ„ ط§ظ„ط®ط·ظˆط§طھ.')}</pre>
        </section>`;
    document.querySelector('#student-report-dialog').showModal();
});
document.querySelector('#student-report-list').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-delete-report]');
    const report = reports.find((item) => item.id === button?.dataset.deleteReport);
    if (!report || !confirm(`ط³ظٹط¤ط¯ظٹ ط°ظ„ظƒ ط¥ظ„ظ‰ ط­ط°ظپ ط¬ظ…ظٹط¹ ظ†طھط§ط¦ط¬ ${report.student_name} ظپظٹ ${report.grade}. ظ‡ظ„ طھط±ظٹط¯ ط§ظ„ظ…طھط§ط¨ط¹ط©طں`)) return;
    try {
        await backend.deleteStudentAttempts(report.student_name, report.grade);
        reports = await loadStudentReports();
        renderReports();
        renderAnalytics();
        showStatus('ط­ظڈط°ظپطھ ط¬ظ…ظٹط¹ ظ†طھط§ط¦ط¬ ط§ظ„ط·ط§ظ„ط¨/ط© ظ…ظ† ظ‚ط§ط¹ط¯ط© ط§ظ„ط¨ظٹط§ظ†ط§طھ.');
    } catch (error) {
        showStatus(`طھط¹ط°ط± ط­ط°ظپ ط§ظ„ظ†طھط§ط¦ط¬: ${error.message}`, true);
    }
});

document.querySelectorAll('[data-close-report]').forEach((button) => {
    button.addEventListener('click', () => document.querySelector('#student-report-dialog').close());
});
document.querySelector('#print-student-report').addEventListener('click', () => {
    const printRoot = document.querySelector('#student-report-print-root');
    printRoot.replaceChildren(document.querySelector('#report-preview-content').cloneNode(true));
    printRoot.hidden = false;
    document.body.classList.add('printing-student-report');
    window.print();
});
window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-student-report');
    const printRoot = document.querySelector('#student-report-print-root');
    printRoot.hidden = true;
    printRoot.replaceChildren();
});

document.querySelector('#platform-settings').addEventListener('submit', async (event) => {
    event.preventDefault();
    settings = {
        name: document.querySelector('#platform-name').value.trim(),
        school: document.querySelector('#school-name').value.trim(),
        format: document.querySelector('#report-format').value,
        language: document.querySelector('#language-setting').value,
        showDetails: document.querySelector('#show-student-details').checked,
        allowSupport: document.querySelector('#allow-support').checked
    };
    try {
        await backend.saveContent('settings', settings);
        showStatus(`طھظ… ط­ظپط¸ ط¥ط¹ط¯ط§ط¯ط§طھ ${settings.name}.`);
    } catch (error) {
        showStatus(`طھط¹ط°ط± ط­ظپط¸ ط§ظ„ط¥ط¹ط¯ط§ط¯ط§طھ: ${error.message}`, true);
    }
});

document.querySelector('#account-editor').addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = document.querySelector('#account-message');
    try {
        await backend.updateDisplayName(document.querySelector('#account-name').value.trim());
        profile.display_name = document.querySelector('#account-name').value.trim();
        document.querySelector('#dashboard-account').textContent = `ظ…ط±ط­ط¨ظ‹ط§ ${profile.display_name}`;
        message.textContent = 'طھظ… طھط­ط¯ظٹط« ط§ظ„ط§ط³ظ… ط§ظ„ط¸ط§ظ‡ط±.';
    } catch (error) {
        message.textContent = `طھط¹ط°ط± طھط­ط¯ظٹط« ط§ظ„ط­ط³ط§ط¨: ${error.message}`;
    }
});

document.querySelector('#question-search').addEventListener('input', renderQuestions);
document.querySelector('#question-stage').addEventListener('change', () => {
    document.querySelector('#question-editor').classList.remove('open');
    editingQuestion = null;
    renderQuestions();
});
document.querySelector('#add-question').addEventListener('click', () => openQuestionEditor());
document.querySelector('#cancel-question').addEventListener('click', () => {
    document.querySelector('#question-editor').classList.remove('open');
    editingQuestion = null;
});
document.querySelector('#question-editor').addEventListener('submit', async (event) => {
    event.preventDefault();
    const answer = Number(document.querySelector('#answer-index').value);
    const choices = [0, 1, 2, 3].map((number) => document.querySelector(`#choice-${number}`).value.trim());
    const skill = document.querySelector('#question-skill').value;
    const text = document.querySelector('#question-text').value.trim();
    if (!text || !choices.every(Boolean) || !Number.isInteger(answer) || answer < 0 || answer > 3) {
        showStatus('ط£ظƒظ…ظ„ ظ†طµ ط§ظ„ط³ط¤ط§ظ„ ظˆط§ظ„ط®ظٹط§ط±ط§طھ ظˆط­ط¯ط¯ ط±ظ‚ظ… ط§ظ„ط¥ط¬ط§ط¨ط© ظ…ظ† 0 ط¥ظ„ظ‰ 3.', true);
        return;
    }
    const stage = document.querySelector('#question-stage').value;
    const question = {
        text,
        choices,
        skill,
        difficulty: Number(document.querySelector('#question-difficulty').value),
        answer,
        explanation: document.querySelector('#question-explanation').value.trim(),
        passage: document.querySelector('#question-passage').value.trim(),
        creator: profile.display_name || profile.email
    };
    if (editingQuestion === null) questions[stage].push(question);
    else questions[stage][editingQuestion] = question;
    try {
        await saveQuestions();
        document.querySelector('#question-editor').classList.remove('open');
        editingQuestion = null;
    } catch (error) {
        showStatus(`طھط¹ط°ط± ط­ظپط¸ ط§ظ„ط³ط¤ط§ظ„: ${error.message}`, true);
    }
});
document.querySelector('#question-list').addEventListener('click', async (event) => {
    const edit = event.target.closest('[data-edit-question]');
    const remove = event.target.closest('[data-delete-question]');
    if (edit) openQuestionEditor(Number(edit.dataset.editQuestion));
    if (remove && confirm('ط­ط°ظپ ط§ظ„ط³ط¤ط§ظ„ ظ†ظ‡ط§ط¦ظٹظ‹ط§طں')) {
        const stage = document.querySelector('#question-stage').value;
        questions[stage].splice(Number(remove.dataset.deleteQuestion), 1);
        try {
            await saveQuestions();
        } catch (error) {
            showStatus(`طھط¹ط°ط± ط­ط°ظپ ط§ظ„ط³ط¤ط§ظ„: ${error.message}`, true);
        }
    }
});

document.querySelector('#intervention-list').addEventListener('change', async (event) => {
    const field = event.target.closest('[data-intervention-content]');
    if (!field) return;
    interventions[Number(field.dataset.interventionContent)].content = field.value;
    try {
        await backend.saveContent('interventions', interventions);
        showStatus('طھظ… ط­ظپط¸ ط§ظ„طھط¯ط®ظ„ ط§ظ„طھط¹ظ„ظٹظ…ظٹ.');
    } catch (error) {
        showStatus(`طھط¹ط°ط± ط­ظپط¸ ط§ظ„طھط¯ط®ظ„: ${error.message}`, true);
    }
});

document.querySelector('#support-tickets').addEventListener('click', async (event) => {
    const card = event.target.closest('[data-ticket]');
    if (!card) return;
    const ticketCode = card.dataset.ticket;
    try {
        if (event.target.closest('[data-save-support]')) {
            const reply = card.querySelector('[data-support-reply]').value.trim();
            if (!reply) {
                showStatus('اكتب رد الدعم قبل الإرسال.', true);
                return;
            }
            await backend.updateTicket(ticketCode, 'تم الرد', reply);
            tickets = validRows(await backend.loadTickets(), 'ط·ظ„ط¨ط§طھ ط§ظ„ط¯ط¹ظ…');
            renderSupport();
            showStatus('تم إرسال الرد وتم تحديث حالة التذكرة إلى تم الرد.');
        } else if (event.target.closest('[data-delete-support]') && confirm('ط­ط°ظپ طھط°ظƒط±ط© ط§ظ„ط¯ط¹ظ… ظ†ظ‡ط§ط¦ظٹظ‹ط§طں')) {
            await backend.deleteTicket(ticketCode);
            tickets = validRows(await backend.loadTickets(), 'ط·ظ„ط¨ط§طھ ط§ظ„ط¯ط¹ظ…');
            renderSupport();
            showStatus('طھظ… ط­ط°ظپ ط§ظ„طھط°ظƒط±ط©.');
        }
    } catch (error) {
        showStatus(`طھط¹ط°ط± طھط­ط¯ظٹط« ط§ظ„طھط°ظƒط±ط©: ${error.message}`, true);
    }
});

document.querySelector('#teacher-editor').addEventListener('submit', async (event) => {
    event.preventDefault();
    const permissions = [...document.querySelectorAll('input[name="permission"]:checked')]
        .map((field) => field.value);
    if (permissions.length === 0) {
        showStatus('ط§ط®طھط± طµظ„ط§ط­ظٹط© ظˆط§ط­ط¯ط© ط¹ظ„ظ‰ ط§ظ„ط£ظ‚ظ„ ظ‚ط¨ظ„ ط¥ط±ط³ط§ظ„ ط§ظ„ط¯ط¹ظˆط©.', true);
        return;
    }
    const grades = [...document.querySelectorAll('#teacher-grade-options input[name="teacher-grade"]:checked')]
        .map((field) => field.value);
    if (['reports', 'analytics'].some((permission) => permissions.includes(permission)) && grades.length === 0) {
        showStatus('ط§ط®طھط± طµظپظ‹ط§ ظˆط§ط­ط¯ظ‹ط§ ط¹ظ„ظ‰ ط§ظ„ط£ظ‚ظ„ ط¹ظ†ط¯ طھظپط¹ظٹظ„ ط§ظ„طھظ‚ط§ط±ظٹط± ط£ظˆ ط§ظ„طھط­ظ„ظٹظ„ط§طھ.', true);
        return;
    }
    try {
        const invitation = await backend.inviteTeacher({
            email: document.querySelector('#teacher-email').value.trim(),
            displayName: document.querySelector('#teacher-name').value.trim(),
            role: document.querySelector('#teacher-role').value,
            schoolName: document.querySelector('#teacher-school').value.trim(),
            grades,
            subjects: [],
            permissions,
            redirectTo: new URL('create-password.html', window.location.href).toString()
        });
        profile.school_name = document.querySelector('#teacher-school').value.trim();
        teachers = validRows(await backend.loadTeachers(), 'ط­ط³ط§ط¨ط§طھ ط§ظ„ظ…ط¹ظ„ظ…ظٹظ†');
        renderTeachers();
        event.target.reset();
        document.querySelector('#teacher-school').value = profile.school_name || '';
        updateTeacherInvitationForm();
        showStatus(`ط£ظڈط±ط³ظ„طھ ط¯ط¹ظˆط© ط§ظ„ظ…ط¹ظ„ظ… ط¥ظ„ظ‰ ط¨ط±ظٹط¯ظ‡ ط§ظ„ط¥ظ„ظƒطھط±ظˆظ†ظٹ. ط³ظٹظڈظ†ط´ط¦ ظƒظ„ظ…ط© ظ…ط±ظˆط±ظ‡ ط¹ط¨ط± طµظپط­ط© ط§ظ„ظ‚ط¨ظˆظ„: ${invitation.redirectTo}`);
    } catch (error) {
        showStatus(`طھط¹ط°ط± ط¯ط¹ظˆط© ط§ظ„ظ…ط¹ظ„ظ…: ${error.message}`, true);
    }
});

document.querySelector('#teacher-role').addEventListener('change', updateTeacherInvitationForm);
document.querySelectorAll('#teacher-editor input[name="permission"]').forEach((field) => {
    field.addEventListener('change', updateTeacherInvitationForm);
});

document.querySelector('#teacher-list').addEventListener('click', async (event) => {
    const saveButton = event.target.closest('[data-save-teacher]');
    if (saveButton) {
        const teacher = teachers.find((item) => item.id === saveButton.dataset.saveTeacher);
        const card = saveButton.closest('[data-teacher-card]');
        if (!teacher || !card) return;
        saveButton.disabled = true;
        try {
            const updates = {
                permissions: [...card.querySelectorAll('[data-edit-permission]:checked')].map((field) => field.value),
                assigned_grades: [...card.querySelectorAll('[data-edit-grades] input:checked')].map((field) => field.value)
            };
            const roleField = card.querySelector('[data-edit-role]');
            if (roleField) updates.role = roleField.value;
            const schoolField = card.querySelector('[data-edit-school]');
            if (schoolField) updates.school_name = schoolField.value.trim();
            const { data, error } = await backend.requireClient().from('profiles')
                .update(updates)
                .eq('id', teacher.id)
                .select('id')
                .maybeSingle();
            if (error) throw error;
            if (!data) throw new Error('ظ„ظ… ظٹطھظ… طھط­ط¯ظٹط« ط§ظ„ظ…ط³طھط®ط¯ظ…. ظ‚ط¯ ظ„ط§ طھظ…ظ„ظƒ طµظ„ط§ط­ظٹط© ط¥ط¯ط§ط±طھظ‡.');
            teachers = validRows(await backend.loadTeachers(), 'ط­ط³ط§ط¨ط§طھ ط§ظ„ظ…ط¹ظ„ظ…ظٹظ†');
            renderTeachers();
            showStatus('طھظ… ط­ظپط¸ طµظ„ط§ط­ظٹط§طھ ظˆط¥ط³ظ†ط§ط¯ ط§ظ„ظ…ط³طھط®ط¯ظ….');
        } catch (error) {
            showStatus(`طھط¹ط°ط± ط­ظپط¸ طµظ„ط§ط­ظٹط§طھ ط§ظ„ظ…ط³طھط®ط¯ظ…: ${error.message}`, true);
            saveButton.disabled = false;
        }
        return;
    }

            ${teacher.invitation_accepted ? `<button type="button" class="secondary-button" data-reset-teacher-password="${escapeHtml(teacher.id)}">إرسال رابط إعادة تعيين كلمة المرور</button>` : ''}
    if (resetButton) {
        const teacher = teachers.find((item) => item.id === resetButton.dataset.resetTeacherPassword);
        if (!teacher) return;
        resetButton.disabled = true;
        try {
            const redirectTo = new URL('update-password.html', window.location.href).toString();
            const { error } = await backend.requireClient().auth.resetPasswordForEmail(teacher.email, { redirectTo });
            if (error) throw error;
            showStatus(`طھظ… ط¥ط±ط³ط§ظ„ ط±ط§ط¨ط· ط¥ط¹ط§ط¯ط© طھط¹ظٹظٹظ† ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط± ط¥ظ„ظ‰ ${teacher.email}.`);
        } catch (error) {
            showStatus(`طھط¹ط°ط± ط¥ط±ط³ط§ظ„ ط±ط§ط¨ط· ط¥ط¹ط§ط¯ط© طھط¹ظٹظٹظ† ظƒظ„ظ…ط© ط§ظ„ظ…ط±ظˆط±: ${error.message}`, true);
        } finally {
            resetButton.disabled = false;
        }
        return;
    }

    const deleteButton = event.target.closest('[data-delete-teacher]');
    if (deleteButton) {
        const teacher = teachers.find((item) => item.id === deleteButton.dataset.deleteTeacher);
        if (!teacher) return;
        if (!confirm(`ط­ط°ظپ ط­ط³ط§ط¨ ${teacher.display_name || teacher.email} ظ†ظ‡ط§ط¦ظٹظ‹ط§طں ط³ظٹط­ط°ظپ ط­ط³ط§ط¨ ط§ظ„ط¯ط®ظˆظ„ ظˆط³ط¬ظ„ ط§ظ„طµظ„ط§ط­ظٹط§طھ ط§ظ„ظ…ط±طھط¨ط· ط¨ظ‡.`)) return;
        deleteButton.disabled = true;
        try {
            await backend.deleteTeacher(teacher.id);
            teachers = validRows(await backend.loadTeachers(), 'ط­ط³ط§ط¨ط§طھ ط§ظ„ظ…ط¹ظ„ظ…ظٹظ†');
            renderTeachers();
            showStatus('طھظ… ط­ط°ظپ ط­ط³ط§ط¨ ط§ظ„ظ…ط¹ظ„ظ… ظ†ظ‡ط§ط¦ظٹظ‹ط§.');
        } catch (error) {
            showStatus(`طھط¹ط°ط± ط­ط°ظپ ط­ط³ط§ط¨ ط§ظ„ظ…ط¹ظ„ظ…: ${error.message}`, true);
            deleteButton.disabled = false;
        }
        return;
    }

    const button = event.target.closest('[data-toggle-teacher]');
    if (!button) return;
    const teacher = teachers.find((item) => item.id === button.dataset.toggleTeacher);
    if (!teacher) return;
    if (teacher.active && !confirm('ط³ظٹظڈط¹ط·ظ‘ظ„ ط§ظ„ط­ط³ط§ط¨ ظˆظٹظڈظ…ظ†ط¹ ظ…ظ† ط§ظ„ظˆطµظˆظ„ ط¥ظ„ظ‰ ط§ظ„ط¨ظٹط§ظ†ط§طھ ط¯ظˆظ† ط­ط°ظپ ط³ط¬ظ„ط§طھظ‡. ظ‡ظ„ طھط±ظٹط¯ ط§ظ„ظ…طھط§ط¨ط¹ط©طں')) return;
    try {
        const { data, error } = await backend.requireClient().from('profiles')
            .update({ active: !teacher.active })
            .eq('id', teacher.id)
            .select('id')
            .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('ظ„ظ… ظٹطھظ… طھط­ط¯ظٹط« ط­ط§ظ„ط© ط§ظ„ط­ط³ط§ط¨. ظ‚ط¯ ظ„ط§ طھظ…ظ„ظƒ طµظ„ط§ط­ظٹط© ط¥ط¯ط§ط±طھظ‡.');
        teachers = validRows(await backend.loadTeachers(), 'ط­ط³ط§ط¨ط§طھ ط§ظ„ظ…ط¹ظ„ظ…ظٹظ†');
        renderTeachers();
        showStatus('طھظ… طھط­ط¯ظٹط« ط­ط§ظ„ط© ط­ط³ط§ط¨ ط§ظ„ظ…ط¹ظ„ظ….');
    } catch (error) {
        showStatus(`طھط¹ط°ط± طھط­ط¯ظٹط« ط­ط³ط§ط¨ ط§ظ„ظ…ط¹ظ„ظ…: ${error.message}`, true);
    }
});

document.querySelector('#teacher-list').addEventListener('change', (event) => {
    const roleField = event.target.closest('[data-edit-role]');
    if (!roleField) return;
    const managePermission = roleField.closest('[data-teacher-card]')
        .querySelector('[data-edit-permission][value="manage_teachers"]');
    const option = managePermission.closest('label');
    const isManager = roleField.value === 'school_manager';
    option.hidden = !isManager;
    option.classList.toggle('hidden', !isManager);
    option.style.display = isManager ? '' : 'none';
    if (!isManager) managePermission.checked = false;
    managePermission.disabled = profile.role !== 'owner';
});

void initialize().catch((error) => {
    console.error('Unable to initialize the teacher dashboard.', error);
    showStatus(`طھط¹ط°ط± طھط­ظ…ظٹظ„ ظ„ظˆط­ط© ط§ظ„ظ…ط¹ظ„ظ…: ${error.message}`, true);
});
