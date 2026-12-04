'use client';

import React, { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

export function GlobalSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    if (pathname.startsWith('/admin')) {
      router.push(`/admin/shgs?search=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      router.push(`/member?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <form onSubmit={handleSearch} className="relative hidden lg:block">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
      <input
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search SHGs or members..."
        aria-label="Global search"
        className="h-8 w-44 rounded-md border border-line-strong bg-surface-subtle pl-8 pr-3 text-[12px] text-ink-primary placeholder:text-ink-muted transition-colors focus:w-56 focus:border-brand-700 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand-600/20 xl:w-52"
      />
    </form>
  );
}
