
import { performance } from 'perf_hooks';

// --- MOCK FIRESTORE ---

interface Doc {
    id: string;
    data: () => any;
}

interface QuerySnapshot {
    docs: Doc[];
    forEach: (callback: (doc: Doc) => void) => void;
    size: number;
}

const dbData: { [collection: string]: any[] } = {
    jobs: [],
    applications: [],
    reviewAssignments: [],
};

// Generate Mock Data
const TOTAL_JOBS = 1000;
const INTERVIEWING_JOBS = 50;
const APPS_TOTAL = 10000;
const ASSIGNMENTS_TOTAL = 3000;

console.log("Generating Mock Data...");
for (let i = 0; i < TOTAL_JOBS; i++) {
    dbData.jobs.push({
        id: `job_${i}`,
        status: i < INTERVIEWING_JOBS ? 'under-review' : 'closed',
        title: `Job ${i}`,
    });
}

for (let i = 0; i < APPS_TOTAL; i++) {
    dbData.applications.push({
        id: `app_${i}`,
        jobId: `job_${Math.floor(Math.random() * TOTAL_JOBS)}`,
        status: 'pending'
    });
}

for (let i = 0; i < ASSIGNMENTS_TOTAL; i++) {
    dbData.reviewAssignments.push({
        id: `assign_${i}`,
        jobId: `job_${Math.floor(Math.random() * TOTAL_JOBS)}`,
        reviewerId: `user_${Math.floor(Math.random() * 100)}`
    });
}
console.log(`Generated: ${dbData.jobs.length} jobs, ${dbData.applications.length} apps, ${dbData.reviewAssignments.length} assignments.`);


// Mock SDK functions
let readCount = 0;

const mockDb = {};

function collection(db: any, name: string) {
    return { type: 'collection', name };
}

function collectionGroup(db: any, name: string) {
    return { type: 'collectionGroup', name };
}

function query(col: any, ...constraints: any[]) {
    return { type: 'query', source: col, constraints };
}

function where(field: string, op: string, value: any) {
    return { type: 'where', field, op, value };
}

async function getDocs(q: any): Promise<QuerySnapshot> {
    const collectionName = q.source?.name || q.name;
    let docs = dbData[collectionName] || [];

    // Apply constraints
    if (q.constraints) {
        for (const c of q.constraints) {
            if (c.type === 'where') {
                if (c.op === '==') {
                    docs = docs.filter(d => d[c.field] === c.value);
                } else if (c.op === 'in') {
                    docs = docs.filter(d => c.value.includes(d[c.field]));
                }
            }
        }
    }

    readCount += docs.length;

    // Simulate network delay based on result size (1ms per 10 docs + 50ms overhead)
    await new Promise(resolve => setTimeout(resolve, 50 + (docs.length / 10)));

    return {
        docs: docs.map(d => ({ id: d.id, data: () => d })),
        forEach: (cb) => docs.map(d => ({ id: d.id, data: () => d })).forEach(cb),
        size: docs.length
    };
}

// --- BENCHMARK ---

async function oldImplementation(reviewableJobIds: string[]) {
    readCount = 0;
    const start = performance.now();

    const [appsSnapshot, assignmentsSnapshot] = await Promise.all([
        getDocs(collection(mockDb, 'applications')),
        getDocs(collectionGroup(mockDb, 'reviewAssignments')),
    ]);

    const jobApplicationCounts: { [key: string]: number } = {};
    appsSnapshot.forEach(doc => {
        const jobId = doc.data().jobId;
        if (reviewableJobIds.includes(jobId)) {
            jobApplicationCounts[jobId] = (jobApplicationCounts[jobId] || 0) + 1;
        }
    });

    const reviewerCounts: { [key: string]: number } = {};
    assignmentsSnapshot.forEach(doc => {
        const data = doc.data();
        reviewerCounts[data.jobId] = (reviewerCounts[data.jobId] || 0) + 1;
    });

    const end = performance.now();
    return {
        time: end - start,
        reads: readCount
    };
}

async function newImplementation(reviewableJobIds: string[]) {
    readCount = 0;
    const start = performance.now();

    // Batching logic
    const chunks = [];
    for (let i = 0; i < reviewableJobIds.length; i += 10) { // Using 10 as safe limit for example
        chunks.push(reviewableJobIds.slice(i, i + 10));
    }

    const appsPromises = chunks.map(chunk =>
        getDocs(query(collection(mockDb, 'applications'), where('jobId', 'in', chunk)))
    );

    const assignmentsPromises = chunks.map(chunk =>
        getDocs(query(collection(mockDb, 'reviewAssignments'), where('jobId', 'in', chunk)))
    );

    const snapshots = await Promise.all([...appsPromises, ...assignmentsPromises]);

    // Processing...
    const jobApplicationCounts: { [key: string]: number } = {};
    const reviewerCounts: { [key: string]: number } = {};

    snapshots.forEach(snap => {
        snap.forEach(doc => {
             // Just simulating processing
             const data = doc.data();
             if (data.status) { // app
                 jobApplicationCounts[data.jobId] = (jobApplicationCounts[data.jobId] || 0) + 1;
             } else { // assignment
                 reviewerCounts[data.jobId] = (reviewerCounts[data.jobId] || 0) + 1;
             }
        });
    });

    const end = performance.now();
    return {
        time: end - start,
        reads: readCount
    };
}

async function run() {
    // Get reviewable jobs first (simulating the outer query)
    const jobsRef = dbData.jobs.filter(j => j.status === 'under-review');
    const reviewableJobIds = jobsRef.map(j => j.id);

    console.log(`\nFound ${reviewableJobIds.length} under-review jobs.`);

    console.log("\n--- Running OLD Implementation ---");
    const oldRes = await oldImplementation(reviewableJobIds);
    console.log(`Time: ${oldRes.time.toFixed(2)}ms`);
    console.log(`Docs Read: ${oldRes.reads}`);

    console.log("\n--- Running NEW Implementation ---");
    const newRes = await newImplementation(reviewableJobIds);
    console.log(`Time: ${newRes.time.toFixed(2)}ms`);
    console.log(`Docs Read: ${newRes.reads}`);

    console.log("\n--- Comparison ---");
    console.log(`Read Reduction: ${oldRes.reads} -> ${newRes.reads} (${((oldRes.reads - newRes.reads) / oldRes.reads * 100).toFixed(1)}%)`);
    console.log(`Speed Improvement: ${oldRes.time.toFixed(2)}ms -> ${newRes.time.toFixed(2)}ms (${(oldRes.time / newRes.time).toFixed(1)}x faster)`);
}

run();
