'use client';

import * as React from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { PlusCircle, Trash2, X } from 'lucide-react';
import { WorkExperience, Education } from '@/ai/flows/extract-cv-flow';
import { Label } from '@/components/ui/label';

type Certification = {
  name: string;
  year: string;
};

export interface SieveCvData {
    name: string;
    title?: string;
    summary: string;
    workExperience: WorkExperience[];
    education: Education[];
    skills: string[];
    certifications?: Certification[];
    sanitizedSummary: string;
    sanitizedWorkExperience: any[];
    sanitizedEducation: any[];
}

const PrintableInput = ({ className, value, ...props }: React.ComponentProps<typeof Input>) => (
    <>
        <Input className={`${className} print:hidden`} value={value} {...props} />
        <div className={`${className} hidden print:block border-none shadow-none focus:ring-0 outline-none bg-transparent resize-none overflow-visible h-auto whitespace-pre-wrap min-h-[1.5em]`}>
            {value}
        </div>
    </>
);

const PrintableTextarea = ({ className, value, ...props }: React.ComponentProps<typeof Textarea>) => (
    <>
        <Textarea className={`${className} print:hidden`} value={value} {...props} />
        <div className={`${className} hidden print:block border-none shadow-none focus:ring-0 outline-none bg-transparent resize-none overflow-visible h-auto whitespace-pre-wrap`}>
            {value}
        </div>
    </>
);


export const SieveCvTemplate = ({ cvData, cvRef, onUpdate }: { cvData: SieveCvData, cvRef: React.Ref<HTMLDivElement>, onUpdate: (data: SieveCvData) => void }) => {
    
    React.useEffect(() => {
        let isUpdated = false;
        const newCvData = { ...cvData };

        if (!newCvData.workExperience || newCvData.workExperience.length === 0) {
            newCvData.workExperience = [{ title: '', company: '', startDate: '', endDate: '', responsibilities: [''] }];
            isUpdated = true;
        }

        if (!newCvData.education || newCvData.education.length === 0) {
            newCvData.education = [{ school: '', degree: '', fieldOfStudy: '', endDate: '' }];
            isUpdated = true;
        }
        
        if (isUpdated) {
            onUpdate(newCvData);
        }
    }, []);

    const handleChange = (field: string, value: any, section?: keyof SieveCvData, index?: number, subField?: string, respIndex?: number) => {
        let newData = { ...cvData };
        if (section && index !== undefined && subField && (newData[section] as any[])[index]) {
            if (respIndex !== undefined) {
                ((newData[section] as any)[index][subField] as string[])[respIndex] = value;
            } else {
                (newData[section] as any)[index][subField] = value;
            }
        } else if (section && index !== undefined && (newData[section] as any[])[index]) {
             (newData[section] as any[])[index] = value;
        } else if (field) {
             (newData as any)[field] = value;
        }
        onUpdate(newData);
    };

    const addWorkExperience = () => {
        const newExperience = { title: 'Job Title', company: 'Company Name', startDate: 'Month Year', endDate: 'Present', responsibilities: ['Responsibility'] };
        onUpdate({ ...cvData, workExperience: [...cvData.workExperience, newExperience] });
    };

    const removeWorkExperience = (index: number) => {
        if (cvData.workExperience.length <= 1) return;
        const newWorkExperience = cvData.workExperience.filter((_, i) => i !== index);
        onUpdate({ ...cvData, workExperience: newWorkExperience });
    };

    const addEducation = () => {
        const newEducation = { school: 'University Name', degree: 'Degree', fieldOfStudy: 'Field of Study', endDate: 'Year' };
        onUpdate({ ...cvData, education: [...cvData.education, newEducation] });
    };

    const removeEducation = (index: number) => {
        if (cvData.education.length <= 1) return;
        const newEducation = cvData.education.filter((_, i) => i !== index);
        onUpdate({ ...cvData, education: newEducation });
    };

    const addSkill = () => {
        onUpdate({ ...cvData, skills: [...cvData.skills, 'New Skill'] });
    };
    const removeSkill = (index: number) => {
        const newSkills = cvData.skills.filter((_, i) => i !== index);
        onUpdate({ ...cvData, skills: newSkills });
    };

    const addCertification = () => {
        const newCert = { name: 'Certification Name', year: 'Year' };
        const certifications = cvData.certifications ? [...cvData.certifications, newCert] : [newCert];
        onUpdate({ ...cvData, certifications });
    };

    const removeCertification = (index: number) => {
        if (!cvData.certifications) return;
        const newCerts = cvData.certifications.filter((_, i) => i !== index);
        onUpdate({ ...cvData, certifications: newCerts });
    };


    return (
    <div ref={cvRef} className="font-cv-body rounded-lg border bg-white p-6 md:p-8 shadow-md transition-all duration-300 hover:shadow-xl text-[12pt] leading-normal w-full print:shadow-none print:border-0">
        <header className="flex items-start justify-between border-b pb-4 mb-4">
            <Image src="/sieve-logo.png" alt="Sieve Logo" width={150} height={48} />
            <div className="text-right">
                <PrintableInput
                    value={cvData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="text-3xl font-bold font-cv-body text-right border-0 shadow-none focus-visible:ring-0 p-0 h-auto"
                />
                {cvData.title && 
                    <PrintableInput 
                        value={cvData.title}
                        onChange={(e) => handleChange('title', e.target.value)}
                        className="text-muted-foreground text-right border-0 shadow-none focus-visible:ring-0 p-0 h-auto"
                    />
                }
            </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div className="md:col-span-2 space-y-8">
                <section>
                    <h3 className="text-xl font-bold font-cv-body text-accent mb-4 border-b pb-2">Candidate Summary</h3>
                    <PrintableTextarea
                        value={cvData.summary}
                        onChange={(e) => handleChange('summary', e.target.value)}
                        className="text-gray-700 border-0 shadow-none focus-visible:ring-0 p-0"
                        rows={5}
                    />
                </section>
                <section>
                    <div className="flex justify-between items-center mb-4 border-b pb-2">
                        <h3 className="text-xl font-bold font-cv-body text-accent">Work Experience</h3>
                        <Button variant="outline" size="sm" onClick={addWorkExperience} className="print:hidden"><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
                    </div>
                    <div className="space-y-6">
                        {cvData.workExperience.map((job, index) => (
                          <div key={index} className="relative pl-6 group space-y-2">
                            <div className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-accent"></div>
                            <Button variant="ghost" size="icon" className="absolute -left-2 top-8 h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity print:hidden" onClick={() => removeWorkExperience(index)} disabled={cvData.workExperience.length <= 1}>
                                <Trash2 className="h-4 w-4"/>
                            </Button>
                            <div>
                                <Label className="text-xs">Title <span className="text-destructive">*</span></Label>
                                <PrintableInput value={job.title} onChange={(e) => handleChange('workExperience', e.target.value, 'workExperience', index, 'title')} className="font-bold font-cv-body text-lg border-0 shadow-none focus-visible:ring-0 p-0 h-auto" />
                            </div>
                            <div>
                                <Label className="text-xs">Company <span className="text-destructive">*</span></Label>
                                <PrintableInput value={job.company} onChange={(e) => handleChange('workExperience', e.target.value, 'workExperience', index, 'company')} className="font-semibold text-gray-800 border-0 shadow-none focus-visible:ring-0 p-0 h-auto" />
                            </div>
                            <div className="flex gap-2">
                                <div className="w-1/2">
                                  <Label className="text-xs">Start Date <span className="text-destructive">*</span></Label>
                                  <PrintableInput value={job.startDate} onChange={(e) => handleChange('workExperience', e.target.value, 'workExperience', index, 'startDate')} className="text-sm text-muted-foreground border-0 shadow-none focus-visible:ring-0 p-0 h-auto w-full" />
                                </div>
                                <div className="w-1/2">
                                  <Label className="text-xs">End Date <span className="text-destructive">*</span></Label>
                                  <PrintableInput value={job.endDate} onChange={(e) => handleChange('workExperience', e.target.value, 'workExperience', index, 'endDate')} className="text-sm text-muted-foreground border-0 shadow-none focus-visible:ring-0 p-0 h-auto w-full" />
                                </div>
                            </div>
                            <div>
                                <Label className="text-xs">Responsibilities</Label>
                                <ul className="mt-1 list-disc pl-5 space-y-1 text-gray-600">
                                {job.responsibilities.map((resp, i) => 
                                    <li key={i}>
                                        <PrintableInput value={resp} onChange={(e) => handleChange('workExperience', e.target.value, 'workExperience', index, 'responsibilities', i)} className="text-gray-600 border-0 shadow-none focus-visible:ring-0 p-0 h-auto w-full"/>
                                    </li>
                                )}
                                </ul>
                            </div>
                          </div>
                        ))}
                    </div>
                </section>
            </div>
            
            <div className="space-y-8">
                <section>
                    <div className="flex justify-between items-center mb-4 border-b pb-2">
                        <h3 className="text-xl font-bold font-cv-body text-accent">Education</h3>
                         <Button variant="outline" size="sm" onClick={addEducation} className="print:hidden"><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
                    </div>
                     <div className="space-y-4">
                        {cvData.education.map((edu, index) => (
                          <div key={index} className="relative pl-6 group space-y-2">
                             <div className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-accent/50"></div>
                             <Button variant="ghost" size="icon" className="absolute -left-2 top-4 h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity print:hidden" onClick={() => removeEducation(index)} disabled={cvData.education.length <= 1}>
                                <Trash2 className="h-4 w-4"/>
                            </Button>
                            <div>
                                <Label className="text-xs">Degree <span className="text-destructive">*</span></Label>
                                <PrintableInput value={edu.degree} onChange={(e) => handleChange('education', e.target.value, 'education', index, 'degree')} className="font-bold font-cv-body border-0 shadow-none focus-visible:ring-0 p-0 h-auto" />
                            </div>
                            <div>
                                <Label className="text-xs">Field of Study</Label>
                                <PrintableInput value={edu.fieldOfStudy} onChange={(e) => handleChange('education', e.target.value, 'education', index, 'fieldOfStudy')} className="font-semibold text-gray-800 border-0 shadow-none focus-visible:ring-0 p-0 h-auto" />
                            </div>
                             <div>
                                <Label className="text-xs">School <span className="text-destructive">*</span></Label>
                                <PrintableInput value={edu.school} onChange={(e) => handleChange('education', e.target.value, 'education', index, 'school')} className="text-sm text-muted-foreground border-0 shadow-none focus-visible:ring-0 p-0 h-auto w-auto" />
                            </div>
                            <div>
                               <Label className="text-xs">End Date <span className="text-destructive">*</span></Label>
                               <PrintableInput value={edu.endDate} onChange={(e) => handleChange('education', e.target.value, 'education', index, 'endDate')} className="text-sm text-muted-foreground border-0 shadow-none focus-visible:ring-0 p-0 h-auto w-auto" />
                            </div>
                          </div>
                        ))}
                    </div>
                </section>

                {cvData.certifications && cvData.certifications.length > 0 && (
                    <section>
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                            <h3 className="text-xl font-bold font-cv-body text-accent">Certifications</h3>
                            <Button variant="outline" size="sm" onClick={addCertification} className="print:hidden"><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
                        </div>
                        <div className="space-y-2">
                            {cvData.certifications.map((cert, index) => (
                                <div key={index} className="relative group flex gap-2 items-center">
                                    <PrintableInput value={cert.name} onChange={(e) => handleChange('certifications', e.target.value, 'certifications', index, 'name')} className="font-semibold text-gray-800 border-0 shadow-none focus-visible:ring-0 p-0 h-auto" />
                                    <PrintableInput value={cert.year} onChange={(e) => handleChange('certifications', e.target.value, 'certifications', index, 'year')} className="text-sm text-muted-foreground border-0 shadow-none focus-visible:ring-0 p-0 h-auto w-16 text-right" />
                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity print:hidden" onClick={() => removeCertification(index)}>
                                        <Trash2 className="h-4 w-4"/>
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
                
                <section>
                    <div className="flex justify-between items-center mb-4 border-b pb-2">
                        <h3 className="text-xl font-bold font-cv-body text-accent">Skills</h3>
                        <Button variant="outline" size="sm" onClick={addSkill} className="print:hidden"><PlusCircle className="mr-2 h-4 w-4" /> Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {cvData.skills.map((skill, index) => (
                             <div key={index} className="group relative">
                                <PrintableInput 
                                    value={skill}
                                    onChange={(e) => {
                                        const newSkills = [...cvData.skills];
                                        newSkills[index] = e.target.value;
                                        handleChange('skills', newSkills)
                                    }}
                                    className="bg-gray-100 border border-gray-300 text-gray-800 font-medium text-sm px-3 py-1 rounded-full h-auto pr-8 print:pr-3"
                                />
                                <Button variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity print:hidden" onClick={() => removeSkill(index)}>
                                    <X className="h-3 w-3"/>
                                </Button>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </main>
    </div>
);
}
