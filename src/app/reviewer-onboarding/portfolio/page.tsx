'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trash2, ArrowLeft, ArrowRight, Link as LinkIcon, FileJson } from 'lucide-react';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Progress } from '@/components/ui/progress';

type PortfolioItem = {
    type: 'link' | 'file';
    value: string;
    fileName?: string;
}

export default function PortfolioStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const [portfolio, setPortfolio] = useState<PortfolioItem[]>(data.portfolio || []);
    const [link, setLink] = useState('');
    const { toast } = useToast();
    const router = useRouter();
    
    useEffect(() => {
        setPortfolio(data.portfolio || []);
    }, [data.portfolio]);

    const addLink = () => {
        if(link && (link.startsWith('http://') || link.startsWith('https://'))) {
            const newPortfolio: PortfolioItem[] = [...portfolio, {type: 'link', value: link}];
            setPortfolio(newPortfolio);
            setLink('');
        } else {
            toast({ variant: 'destructive', title: 'Invalid URL', description: 'Please enter a valid URL starting with http:// or https://' });
        }
    };

    const handleRemove = (index: number) => {
        setPortfolio(portfolio.filter((_, i) => i !== index));
    };

    const handleNext = async () => {
        const nextStep = 11;
        const updates = { portfolio, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/languages');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/cv-review');
    };

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(10 / 12) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Showcase Your Work</CardTitle>
                <CardDescription>Add links to your portfolio to demonstrate your expertise. This step is optional.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="p-4 border rounded-md space-y-4">
                    <Label htmlFor="link-input">Add a link</Label>
                    <div className="flex gap-2">
                        <Input id="link-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.com/my-work" />
                        <Button onClick={addLink}>Add Link</Button>
                    </div>
                </div>
                <div className="space-y-4">
                    <Label>Your Portfolio Items</Label>
                    <div className="flex flex-col gap-2 p-4 border rounded-md min-h-[8rem] bg-muted/50">
                        {portfolio.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">Your added portfolio items will appear here.</p>
                        ) : portfolio.map((item, index) => (
                            <div key={index} className="flex items-center justify-between gap-2 bg-background p-2 rounded-md border">
                                <div className="flex items-center gap-2 overflow-hidden">
                                {item.type === 'link' ? <LinkIcon className="h-4 w-4 shrink-0" /> : <FileJson className="h-4 w-4 shrink-0" />}
                                <a href={item.value} target="_blank" rel="noopener noreferrer" className="truncate text-sm font-medium hover:underline">
                                    {item.fileName || item.value}
                                </a>
                                </div>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => handleRemove(index)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext}>
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(10 / 12) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
