
'use client';

import { useState, useRef, useEffect, DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Textarea } from '@/components/ui/textarea';
import { useJobPosting } from '@/context/JobPostingContext';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Separator } from '@/components/ui/separator';

export default function PostJobDescriptionPage() {
    const { jobData, updateJobData, isEditMode } = useJobPosting();
    const [description, setDescription] = useState(jobData.description || '');
    const [attachment, setAttachment] = useState<File | null>(jobData.attachment);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();
    const MAX_CHARS = 5000;

    useEffect(() => {
        setDescription(jobData.description || '');
        setAttachment(jobData.attachment);
    }, [jobData]);


    const handleNext = () => {
        updateJobData({ description, attachment });
        const nextPath = isEditMode ? `/client/post-job/${jobData.id}/edit?step=review` : '/client/post-job/review';
        router.push(nextPath);
    };

    const handleBack = () => {
        router.back();
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setAttachment(e.target.files[0]);
        }
    };
    
    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };
    
    const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };
    
    const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            setAttachment(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };

    const professionalExpectations = [
        "Clear expectations about your task or deliverables",
        "The skills required for your work",
        "Good communication",
        "Details about how you or your team like to work"
    ];

    return (
        <div className="flex flex-col min-h-screen">
            <div className="flex-grow container mx-auto px-4 py-12">
                <div className="grid md:grid-cols-2 gap-16 items-start">
                    <div className="text-gray-800 md:sticky md:top-24">
                        <h1 className="text-6xl font-headline text-gray-800 leading-tight">
                            Finally, let's talk<br/>about the job.
                        </h1>
                        <p className="mt-8 text-lg font-semibold text-gray-700">Professionals are looking for:</p>
                        <ul className="mt-4 space-y-3 text-gray-600 list-disc list-inside">
                            {professionalExpectations.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                    </div>
                    <div className="space-y-8">
                       <div>
                            <div className="flex justify-between items-center mb-2">
                                <Label htmlFor="job-description" className="text-lg font-medium text-gray-700">Job Description</Label>
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="link" className="p-0 h-auto">Need help? See examples of detailed descriptions</Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-[625px]">
                                        <DialogHeader>
                                        <DialogTitle>Job Description Examples</DialogTitle>
                                        <DialogDescription>
                                            Use these examples as a guide to write a clear and effective job description.
                                        </DialogDescription>
                                        </DialogHeader>
                                        <div className="py-4 space-y-6 max-h-[60vh] overflow-y-auto">
                                            <div>
                                                <h4 className="font-semibold mb-2">Example 1: Senior Full Stack Developer (React/Node.js)</h4>
                                                <p className="text-sm text-muted-foreground p-4 bg-muted/50 rounded-md whitespace-pre-wrap">
{`We are seeking an experienced Senior Full Stack Developer to join our dynamic team. The ideal candidate will have a strong background in building scalable web applications using React for the frontend and Node.js for the backend.

Responsibilities:
- Lead the development of new features from concept to deployment.
- Design and implement robust APIs and microservices.
- Mentor junior developers and conduct code reviews to ensure high-quality standards.
- Collaborate with product managers and designers to translate requirements into technical solutions.
- Optimize application for maximum speed and scalability.

Required Skills:
- 5+ years of professional software development experience.
- Expertise in React, Node.js, and TypeScript.
- Strong understanding of RESTful APIs and database design (PostgreSQL preferred).
- Experience with cloud platforms (AWS, GCP, or Azure).`}
                                                </p>
                                            </div>
                                            <Separator />
                                            <div>
                                                <h4 className="font-semibold mb-2">Example 2: Cybersecurity Analyst for Penetration Testing</h4>
                                                <p className="text-sm text-muted-foreground p-4 bg-muted/50 rounded-md whitespace-pre-wrap">
{`We are looking for a skilled Cybersecurity Analyst to conduct a comprehensive penetration test on our new e-commerce web application. The goal is to identify and document vulnerabilities before our public launch.

Project Scope:
- Perform black-box and grey-box testing on our web application and associated APIs.
- Analyze network infrastructure and identify potential security flaws.
- Attempt to exploit vulnerabilities to assess their impact.
- Document all findings in a detailed report, including risk levels and clear remediation steps.
- Provide a debrief session with our development team to discuss the findings.

Required Skills:
- Proven experience in web application penetration testing (3+ years).
- Strong knowledge of OWASP Top 10 vulnerabilities.
- Proficiency with security tools like Burp Suite, Nmap, Metasploit, etc.
- Ability to write clear and actionable reports.
- Relevant certifications (e.g., OSCP, CEH) are a strong plus.`}
                                                </p>
                                            </div>
                                        </div>
                                    </DialogContent>
                                </Dialog>
                            </div>
                            <Textarea 
                                id="job-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Provide a detailed description of the job..."
                                className="mt-2 min-h-[200px]"
                                maxLength={MAX_CHARS}
                            />
                            <p className="text-sm text-right text-muted-foreground mt-2">
                                {MAX_CHARS - description.length} characters left
                            </p>
                       </div>
                        <div className="space-y-4">
                            <Label className="text-lg font-medium text-gray-700">Attachments</Label>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                className="hidden"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.gif"
                            />
                            <div
                                onDragEnter={handleDragEnter}
                                onDragLeave={handleDragLeave}
                                onDragOver={handleDragOver}
                                onDrop={handleDrop}
                                onClick={handleUploadClick}
                                className={cn(
                                    "flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
                                    isDragging ? "border-accent bg-accent/10" : "border-gray-300 hover:border-gray-400 bg-gray-50"
                                )}
                            >
                                <Upload className={cn("w-10 h-10 mb-3", isDragging ? "text-accent" : "text-gray-400")} />
                                <p className="font-semibold">{attachment ? `Selected: ${attachment.name}` : "Drag & drop files here"}</p>
                                <p className="text-sm text-muted-foreground">or click to browse</p>
                                <p className="text-xs text-muted-foreground mt-2">PDF, DOC, PNG, JPG up to 500MB</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="sticky bottom-0 border-t bg-white">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex justify-between items-center">
                        <Button variant="outline" onClick={handleBack}>
                            <ArrowLeft className="mr-2" /> Back
                        </Button>
                        <Button onClick={handleNext} variant="default" size="lg" className="bg-black text-white hover:bg-gray-800">
                            Review Job Post <ArrowRight className="ml-2" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
