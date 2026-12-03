'use client';

import { useState } from 'react';
import Image from 'next/image';
import axios from 'axios';
import { API_BASE_URL } from '@/lib/api/config';
import {
    AlertTriangle,
    CheckCircle2,
    Loader2,
    Lock,
    Mail,
    Phone,
    ShieldAlert,
    Smartphone,
    Trash2,
} from 'lucide-react';

type Step = 'phone' | 'verify' | 'deleted';

export default function DeleteAccountClient() {
    const [step, setStep] = useState<Step>('phone');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [confirmDelete, setConfirmDelete] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);

    const normalizedDigits = phone.replace(/^\+91/, '').replace(/\D/g, '');

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setInfoMessage(null);

        if (!/^[6-9]\d{9}$/.test(normalizedDigits)) {
            setError('Please enter a valid 10-digit Indian mobile number linked to your ParamSukh account.');
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/delete-account/send-otp`, {
                phone: normalizedDigits,
            });
            if (res.data?.success) {
                setInfoMessage(res.data.message || 'Verification OTP sent to your registered mobile number.');
                setStep('verify');
            } else {
                setError(res.data?.message || 'Unable to send OTP.');
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Could not send OTP. Please check your mobile number.');
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmDelete = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setInfoMessage(null);

        if (!/^\d{6}$/.test(otp.trim())) {
            setError('Please enter the 6-digit OTP sent to your mobile number.');
            return;
        }
        if (confirmDelete.trim() !== 'DELETE') {
            setError('Please type DELETE in uppercase to confirm permanent account deletion.');
            return;
        }

        setLoading(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/api/auth/delete-account/confirm`, {
                phone: normalizedDigits,
                otp: otp.trim(),
                confirmDelete: 'DELETE',
            });
            if (res.data?.success) {
                setStep('deleted');
            } else {
                setError(res.data?.message || 'Account deletion failed.');
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Verification failed. Please check the OTP and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-amber-50/70 via-white to-gray-50 text-gray-900">
            {/* Public Header */}
            <header className="border-b border-gray-200 bg-white/90 backdrop-blur">
                <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 overflow-hidden rounded-xl bg-amber-100">
                            <Image
                                src="/paramsukh.png"
                                alt="ParamSukh Logo"
                                fill
                                className="object-cover"
                            />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-gray-900">ParamSukh</h1>
                            <p className="text-xs text-gray-500">Account &amp; Data Deletion Portal</p>
                        </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700 border border-green-200">
                        <Lock className="h-3.5 w-3.5" />
                        OTP Verified
                    </span>
                </div>
            </header>

            <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 space-y-8">
                {/* Intro & Action Card */}
                <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
                    <div className="flex items-start gap-3 mb-6">
                        <div className="rounded-xl bg-red-50 p-2.5 text-red-600">
                            <Trash2 className="h-6 w-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Delete Your ParamSukh Account</h2>
                            <p className="mt-1 text-sm text-gray-600">
                                Use this page to permanently delete your ParamSukh Gurukul mobile app account and associated personal data without needing to open the app.
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                            <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {infoMessage && step === 'verify' && (
                        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
                            <Phone className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" />
                            <span>{infoMessage}</span>
                        </div>
                    )}

                    {step === 'phone' && (
                        <form onSubmit={handleSendOtp} className="space-y-4 max-w-md">
                            <div>
                                <label htmlFor="phone" className="block text-sm font-semibold text-gray-800 mb-1.5">
                                    Registered Mobile Number
                                </label>
                                <div className="flex rounded-xl border border-gray-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-amber-500 focus-within:border-amber-500">
                                    <span className="inline-flex items-center px-3.5 bg-gray-50 border-r border-gray-300 text-sm font-medium text-gray-600">
                                        +91
                                    </span>
                                    <input
                                        id="phone"
                                        type="tel"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                                        placeholder="Enter 10-digit mobile number"
                                        required
                                        className="w-full px-3.5 py-2.5 text-sm text-gray-900 outline-none"
                                    />
                                </div>
                                <p className="mt-1.5 text-xs text-gray-500">
                                    We will send a one-time verification code (OTP) to confirm you own this account.
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 transition"
                            >
                                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                                Send Verification OTP
                            </button>
                        </form>
                    )}

                    {step === 'verify' && (
                        <form onSubmit={handleConfirmDelete} className="space-y-4 max-w-md">
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 flex items-start gap-2">
                                <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                                <span>
                                    Warning: Deleting account <strong>+91 {normalizedDigits}</strong> is permanent and cannot be undone. Active memberships and course progress will be lost immediately.
                                </span>
                            </div>

                            <div>
                                <label htmlFor="otp" className="block text-sm font-semibold text-gray-800 mb-1.5">
                                    6-Digit OTP
                                </label>
                                <input
                                    id="otp"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                    placeholder="Enter 6-digit OTP"
                                    required
                                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 tracking-widest outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>

                            <div>
                                <label htmlFor="confirmDelete" className="block text-sm font-semibold text-gray-800 mb-1.5">
                                    Type <span className="font-mono text-red-600">DELETE</span> to Confirm
                                </label>
                                <input
                                    id="confirmDelete"
                                    type="text"
                                    value={confirmDelete}
                                    onChange={(e) => setConfirmDelete(e.target.value)}
                                    placeholder="DELETE"
                                    required
                                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-red-500"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 transition"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                                    Permanently Delete Account
                                </button>
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => {
                                        setStep('phone');
                                        setOtp('');
                                        setConfirmDelete('');
                                        setError(null);
                                        setInfoMessage(null);
                                    }}
                                    className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
                                >
                                    Change Number
                                </button>
                            </div>
                        </form>
                    )}

                    {step === 'deleted' && (
                        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center max-w-lg">
                            <CheckCircle2 className="mx-auto h-12 w-12 text-green-600 mb-3" />
                            <h3 className="text-lg font-bold text-green-900">Account Permanently Deleted</h3>
                            <p className="mt-2 text-sm text-green-800">
                                Your ParamSukh account (<strong>+91 {normalizedDigits}</strong>) and associated personal profile, course enrollments, assessments, and device sessions have been permanently removed.
                            </p>
                        </div>
                    )}
                </section>

                {/* Google Play Data Deletion Disclosure */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h3 className="text-base font-bold text-gray-900 mb-3">Data Permanently Deleted Immediately</h3>
                        <ul className="space-y-2 text-sm text-gray-600 list-disc pl-5">
                            <li>Account profile (name, mobile number, email address, photo, age, occupation, location)</li>
                            <li>Wellness assessments and personalized recommendations</li>
                            <li>Course enrollments, progress history, and event registrations</li>
                            <li>Saved delivery addresses, shopping cart, wishlist, and notification tokens</li>
                            <li>Active app login sessions across devices</li>
                        </ul>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-gray-900 mb-2">Data Retained for Legal Compliance</h3>
                            <p className="text-sm text-gray-600 leading-relaxed">
                                Completed payment transaction logs and order/tax invoices may be retained as required by applicable Indian accounting, tax, and anti-fraud laws without active account login access.
                            </p>
                        </div>

                        <div className="border-t border-gray-100 pt-4">
                            <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-1.5">
                                <Smartphone className="h-4 w-4 text-amber-600" />
                                Delete Inside the ParamSukh Mobile App
                            </h4>
                            <p className="text-xs text-gray-600">
                                You can also delete your account directly in the mobile app by opening <strong>Profile → Account / Delete Account</strong>.
                            </p>
                        </div>

                        <div className="border-t border-gray-100 pt-4">
                            <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-1.5">
                                <Mail className="h-4 w-4 text-amber-600" />
                                Signed Up Without a Mobile Number?
                            </h4>
                            <p className="text-xs text-gray-600">
                                Email us from your registered address at{' '}
                                <a
                                    href="mailto:support@paramsukhonlinegurukul.com?subject=Account%20Deletion%20Request"
                                    className="font-medium text-amber-700 underline"
                                >
                                    support@paramsukhonlinegurukul.com
                                </a>{' '}
                                and we will process your deletion request within 7 business days.
                            </p>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
