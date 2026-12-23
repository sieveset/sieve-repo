
import { performance } from 'perf_hooks';

// Mocks
const db = {};
const jobData = { title: 'Test Job' };

const top3Apps = Array.from({ length: 3 }, (_, i) => ({
    userId: `user-${i}`,
    appId: `app-${i}`,
    avgScore: 0.9 - i * 0.1
}));

const getDoc = async (ref: any) => {
    // Simulate DB latency
    await new Promise(resolve => setTimeout(resolve, 50));
    return {
        exists: () => true,
        data: () => ({ email: `user-${ref.id}@example.com` })
    };
};

const doc = (db: any, collection: string, id: string) => ({ id });

const sendProfessionalShortlisted = async (email: string, userId: string, data: any) => {
    // Simulate Email Service latency
    await new Promise(resolve => setTimeout(resolve, 100));
};

// Original implementation
async function original() {
    for (const app of top3Apps) {
        const profDoc = await getDoc(doc(db, 'users', app.userId));
        if (profDoc.exists() && profDoc.data()?.email) {
            await sendProfessionalShortlisted(profDoc.data()?.email, app.userId, { jobTitle: jobData.title });
        }
    }
}

// Optimized implementation
async function optimized() {
    await Promise.all(top3Apps.map(async (app) => {
        const profDoc = await getDoc(doc(db, 'users', app.userId));
        if (profDoc.exists() && profDoc.data()?.email) {
            await sendProfessionalShortlisted(profDoc.data()?.email, app.userId, { jobTitle: jobData.title });
        }
    }));
}

async function runBenchmark() {
    console.log('Starting benchmark...');

    const startOriginal = performance.now();
    await original();
    const endOriginal = performance.now();
    console.log(`Original implementation took: ${(endOriginal - startOriginal).toFixed(2)}ms`);

    const startOptimized = performance.now();
    await optimized();
    const endOptimized = performance.now();
    console.log(`Optimized implementation took: ${(endOptimized - startOptimized).toFixed(2)}ms`);
}

runBenchmark();
