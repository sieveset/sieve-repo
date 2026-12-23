import { SieveCvData } from '@/components/SieveCvTemplate';

export const emptyCvData: SieveCvData = {
    name: '',
    summary: '',
    workExperience: [],
    education: [],
    skills: [],
    sanitizedSummary: '',
    sanitizedWorkExperience: [],
    sanitizedEducation: [],
};

export const mergeCvData = (existing: SieveCvData | null | undefined, updates: Partial<SieveCvData>): SieveCvData => {
    return {
        ...emptyCvData,
        ...(existing || {}),
        ...updates,
    } as SieveCvData;
};
