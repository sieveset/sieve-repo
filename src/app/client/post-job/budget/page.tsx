
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ArrowLeft, ArrowRight, DollarSign, HandCoins, WalletCards } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useJobPosting } from '@/context/JobPostingContext';
import { useToast } from '@/hooks/use-toast';

const BudgetInput = ({...props}) => (
    <div className="relative">
        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-8" {...props} />
    </div>
);

export default function PostJobBudgetPage() {
    const { jobData, updateJobData, isEditMode } = useJobPosting();
    const [budgetType, setBudgetType] = useState(jobData.budget.type || 'range');
    const [from, setFrom] = useState(jobData.budget.from || '');
    const [to, setTo] = useState(jobData.budget.to || '');
    const [fixedPrice, setFixedPrice] = useState(jobData.budget.fixedPrice || '');
    const router = useRouter();
    const { toast } = useToast();

    useEffect(() => {
        setBudgetType(jobData.budget.type || 'range');
        setFrom(jobData.budget.from || '');
        setTo(jobData.budget.to || '');
        setFixedPrice(jobData.budget.fixedPrice || '');
    }, [jobData]);

    const handleNext = () => {
        if (budgetType === 'range') {
            const fromValue = parseFloat(from);
            const toValue = parseFloat(to);
            if (!isNaN(fromValue) && !isNaN(toValue) && fromValue > toValue) {
                toast({
                    variant: 'destructive',
                    title: 'Invalid Budget Range',
                    description: 'The "from" amount cannot be greater than the "to" amount.',
                });
                return;
            }
        }

        updateJobData({ budget: { type: budgetType, from, to, fixedPrice } });
        const nextPath = isEditMode ? `/client/post-job/${jobData.id}/edit?step=description` : '/client/post-job/description';
        router.push(nextPath);
    };

    const handleBack = () => {
        router.back();
    };
    
    return (
        <div className="flex flex-col min-h-screen">
            <div className="flex-grow container mx-auto px-4 py-12"> 
                <div className="grid md:grid-cols-2 gap-16 items-center">
                    <div className="text-gray-800">
                        <h1 className="text-6xl font-headline text-gray-800 leading-tight">
                            Tell us about<br/>your budget.
                        </h1>
                        <p className="mt-6 text-lg text-gray-600 max-w-md">
                            This will help us match you to professional within your range.
                        </p>
                    </div>
                    <div className="space-y-6">
                       <RadioGroup value={budgetType} onValueChange={setBudgetType}>
                            <Label htmlFor="payment_range" className={cn("rounded-lg border-2 p-6 cursor-pointer transition-colors block", budgetType === 'range' ? 'border-accent bg-accent/5' : 'border-border bg-transparent hover:border-gray-300')}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <WalletCards className="w-6 h-6 text-gray-700" />
                                        <p className="font-semibold text-lg">Payment range</p>
                                    </div>
                                    <RadioGroupItem value="range" id="payment_range" />
                                </div>
                                <div className="mt-4 grid grid-cols-2 gap-4">
                                    <div>
                                        <Label htmlFor="from_amount" className="text-sm text-muted-foreground">from</Label>
                                        <BudgetInput id="from_amount" placeholder="50" disabled={budgetType !== 'range'} value={from} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFrom(e.target.value)}/>
                                    </div>
                                    <div>
                                        <Label htmlFor="to_amount" className="text-sm text-muted-foreground">to</Label>
                                        <BudgetInput id="to_amount" placeholder="5000" disabled={budgetType !== 'range'} value={to} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTo(e.target.value)}/>
                                    </div>
                                </div>
                                <p className="text-sm text-muted-foreground mt-4">I am looking to spend average range $50 - $5000 for this service</p>
                            </Label>

                            <Label htmlFor="fixed_price" className={cn("rounded-lg border-2 p-6 cursor-pointer transition-colors block", budgetType === 'fixed' ? 'border-accent bg-accent/5' : 'border-border bg-transparent hover:border-gray-300')}>
                                 <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <HandCoins className="w-6 h-6 text-accent" />
                                        <p className="font-semibold text-lg">Fixed Price</p>
                                    </div>
                                    <RadioGroupItem value="fixed" id="fixed_price" />
                                </div>
                                <div className="mt-4">
                                    <BudgetInput placeholder="500" disabled={budgetType !== 'fixed'} value={fixedPrice} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFixedPrice(e.target.value)} />
                                </div>
                                 <p className="text-sm text-muted-foreground mt-4">My budget is a fixed price of $500</p>
                            </Label>
                       </RadioGroup>
                    </div>
                </div>
            </div>
            <div className="sticky bottom-0 border-t bg-white">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex justify-between items-center">
                        <Button variant="outline" onClick={handleBack}>
                            <ArrowLeft className="mr-2" /> Back
                        </Button>
                        <div className="w-1/3">
                            <Progress value={90} className="h-1"/>
                        </div>
                        <Button onClick={handleNext}>
                            Next <ArrowRight className="ml-2" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
