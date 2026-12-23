import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Unavailable } from '@/components/unavailable';

export default function PostJobCommitmentPage() {
  return (
    <div className="container mx-auto flex flex-col items-center gap-6 px-4 py-12">
      <Unavailable title="Your draft is saved">
        Payments are temporarily unavailable, so this job can&apos;t be published yet. You can keep
        editing the draft until they return.
      </Unavailable>
      <Button asChild>
        <Link href="/client/manage-jobs">Back to your jobs</Link>
      </Button>
    </div>
  );
}
