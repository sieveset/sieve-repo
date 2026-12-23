'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, orderBy } from 'firebase/firestore';
import { format } from 'date-fns';
import Link from 'next/link';
import Image from 'next/image';
import { PublicPageLayout } from '@/components/layout/public-page-layout';

interface Post {
    id: string;
    title: string;
    status: 'draft' | 'published';
    createdAt: any;
    imageUrl?: string;
    content?: string;
}

export default function BlogPage() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        const postsQuery = query(collection(db, 'posts'), where('status', '==', 'published'), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
            const postsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
            } as Post));
            setPosts(postsData);
            setLoading(false);
        }, (error) => {
            console.error('Error fetching posts:', error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    return (
        <PublicPageLayout>
            <div className="container mx-auto py-12 px-4">
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-bold font-headline">Market Insights</h1>
                    <p className="text-muted-foreground text-lg max-w-2xl mx-auto mt-4">Insights, news, and stories from the Sieve team.</p>
                </div>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="h-12 w-12 animate-spin text-accent" />
                    </div>
                ) : posts.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {posts.map(post => (
                            <Link key={post.id} href={`/blog/${post.id}`} className="group">
                                <Card className="overflow-hidden h-full flex flex-col">
                                    {post.imageUrl && (
                                        <div className="aspect-video overflow-hidden">
                                             <Image 
                                                src={post.imageUrl} 
                                                alt={post.title} 
                                                width={400} 
                                                height={225}
                                                className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                                            />
                                        </div>
                                    )}
                                    <CardHeader>
                                        <CardTitle className="group-hover:text-accent transition-colors">{post.title}</CardTitle>
                                        <CardDescription>{format(post.createdAt.toDate(), 'PPP')}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-muted-foreground line-clamp-3">
                                            {post.content?.substring(0, 150) || 'No content preview available.'}...
                                        </p>
                                    </CardContent>
                                </Card>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20">
                        <p className="text-muted-foreground">No insights have been published yet. Check back soon!</p>
                    </div>
                )}
            </div>
        </PublicPageLayout>
    );
}
