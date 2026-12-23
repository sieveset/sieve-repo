import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { firestore } from '@/lib/firebase-admin';
import { BlogPostClient } from './blog-post-client';

interface PageProps {
    params: Promise<{ postId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { postId } = await params;

    if (!postId) {
        return {
            title: 'Market Insights - Sieve Scientific',
            description: 'Insights, news, and stories from the Sieve team.',
        };
    }

    try {
        const postDoc = await firestore().collection('posts').doc(postId).get();
        if (postDoc.exists) {
            const data = postDoc.data();
            if (data && data.status === 'published') {
                const title = data.title || 'Market Insight';
                const rawContent = data.content || '';
                const description = rawContent.replace(/[#*`_]/g, '').substring(0, 160).trim() || 'Insights, news, and stories from the Sieve team.';
                const imageUrl = data.imageUrl;

                return {
                    title: `${title} | Sieve Scientific Market Insights`,
                    description,
                    openGraph: {
                        title,
                        description,
                        type: 'article',
                        ...(imageUrl && { images: [{ url: imageUrl, alt: title }] }),
                    },
                    twitter: {
                        card: imageUrl ? 'summary_large_image' : 'summary',
                        title,
                        description,
                        ...(imageUrl && { images: [imageUrl] }),
                    },
                };
            }
        }
    } catch (error) {
        console.error('Error generating metadata for blog post:', error);
    }

    return {
        title: 'Market Insight - Sieve Scientific',
        description: 'Insights, news, and stories from the Sieve team.',
    };
}

export default async function BlogPostPage({ params }: PageProps) {
    const { postId } = await params;
    const data = (await firestore().collection('posts').doc(postId).get()).data();
    if (data?.status !== 'published') notFound();

    return (
        <BlogPostClient
            post={{
                id: postId,
                title: data.title || '',
                createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : (data.createdAt ?? null),
                imageUrl: data.imageUrl || null,
                content: data.content || '',
            }}
        />
    );
}
