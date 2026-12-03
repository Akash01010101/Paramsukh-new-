import type { Metadata } from 'next';
import DeleteAccountClient from './DeleteAccountClient';

export const metadata: Metadata = {
    title: 'Delete Account | ParamSukh',
    description:
        'Permanently delete your ParamSukh account and personal data, or review what data is removed and retained.',
};

export default function DeleteAccountPage() {
    return <DeleteAccountClient />;
}
