'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, Share2, Copy, Check, Linkedin, Facebook, MessageCircle, Twitter } from 'lucide-react';
import { PublicPageLayout } from '@/components/layout/public-page-layout';
import Image from 'next/image';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { MarkdownRenderer } from '@/components/content/markdown-renderer';
import { useToast } from '@/hooks/use-toast';

export interface PublishedPost {
    id: string;
    title: string;
    /** ISO 8601, or null when the post has no creation date. */
    createdAt: string | null;
    imageUrl: string | null;
    content: string;
}

export function BlogPostClient({ post }: { post: PublishedPost }) {
    const router = useRouter();
    const { toast } = useToast();
    const [copied, setCopied] = useState(false);
    const [shareUrl, setShareUrl] = useState('');

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setShareUrl(window.location.href);
        }
    }, []);

    const handleCopyLink = () => {
        if (typeof window !== 'undefined') {
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            toast({
                title: "Link copied!",
                description: "Market Insight link copied to clipboard.",
            });
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedTitle = encodeURIComponent(post.title);

    const shareLinks = [
        {
            name: 'X (Twitter)',
            icon: Twitter,
            href: `https://x.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
            color: 'hover:bg-slate-800 hover:text-white'
        },
        {
            name: 'LinkedIn',
            icon: Linkedin,
            href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
            color: 'hover:bg-[#0A66C2] hover:text-white'
        },
        {
            name: 'Facebook',
            icon: Facebook,
            href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
            color: 'hover:bg-[#1877F2] hover:text-white'
        },
        {
            name: 'WhatsApp',
            icon: MessageCircle,
            href: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
            color: 'hover:bg-[#25D366] hover:text-white'
        }
    ];

    const formattedDate = post.createdAt ? format(new Date(post.createdAt), 'PPP') : '';

    return (
        <PublicPageLayout>
            <div className="container mx-auto py-12 px-4 max-w-4xl">
                 <Button variant="ghost" onClick={() => router.back()} className="mb-8">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Market Insights
                </Button>
                <article>
                    {post.imageUrl && (
                        <div className="aspect-video relative rounded-lg overflow-hidden mb-8 shadow-md">
                             <Image
                                src={post.imageUrl}
                                alt={post.title}
                                fill
                                className="object-cover"
                                priority
                            />
                        </div>
                    )}
                    <h1 className="text-4xl md:text-5xl font-bold font-headline mb-4">{post.title}</h1>
                    <div className="flex items-center gap-6 text-sm text-muted-foreground mb-8">
                        {formattedDate && (
                            <span className="flex items-center gap-2">
                                <Calendar className="h-4 w-4"/> Published on {formattedDate}
                            </span>
                        )}
                    </div>
                    <div className="mt-6">
                        <MarkdownRenderer content={post.content} />
                    </div>
                </article>

                {/* Found this useful? Share section */}
                <div className="mt-16 pt-8 border-t border-border">
                    <div className="bg-muted/30 border border-border/60 rounded-2xl p-6 md:p-8 space-y-4">
                        <div className="flex items-center gap-2 text-foreground font-bold font-headline text-xl">
                            <Share2 className="h-5 w-5 text-primary" />
                            <span>Found this useful? Share it with your network</span>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            Help others discover data-driven market insights and peer-validated research.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-2">
                            {shareLinks.map((platform) => {
                                const Icon = platform.icon;
                                return (
                                    <Button
                                        key={platform.name}
                                        variant="outline"
                                        size="sm"
                                        asChild
                                        className={`rounded-full transition-all border-border ${platform.color}`}
                                    >
                                        <a
                                            href={platform.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Share on ${platform.name}`}
                                        >
                                            <Icon className="h-4 w-4 mr-2" />
                                            {platform.name}
                                        </a>
                                    </Button>
                                );
                            })}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleCopyLink}
                                className="rounded-full transition-all border-border hover:bg-primary hover:text-white"
                            >
                                {copied ? <Check className="h-4 w-4 mr-2 text-green-500" /> : <Copy className="h-4 w-4 mr-2" />}
                                {copied ? 'Copied!' : 'Copy Link'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </PublicPageLayout>
    );
}
