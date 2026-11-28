import { useEffect, useState } from 'react';
import { pesDataService } from '../services/pesDataService';

interface HeaderProps {
  totalDatasetCount?: number;
  centerLogoUrl?: string;
}

export function Header({ centerLogoUrl }: HeaderProps) {
  const [fetchedLogo, setFetchedLogo] = useState<string>('/assets/logo.png');

  useEffect(() => {
    if (centerLogoUrl) return;
    let mounted = true;
    void pesDataService.getCenterLogo().then((url) => {
      if (mounted) setFetchedLogo(url);
    });
    return () => {
      mounted = false;
    };
  }, [centerLogoUrl]);

  const activeCenterLogo = centerLogoUrl || fetchedLogo || '/assets/logo.png';

  return (
    <header className="relative w-full flex flex-col items-center text-center pt-1">
      {/* Fixed, Unchangeable Top-Left 10T Emblem */}
      <img
        src="/assets/logo.png"
        alt="10T Bn NCC Fixed Emblem"
        className="absolute left-0 top-0 h-10 sm:h-12 w-auto object-contain select-none pointer-events-none"
        style={{ filter: 'drop-shadow(0 4px 8px rgba(15, 23, 42, 0.14))' }}
      />

      {/* Admin-Changeable Center Logo */}
      <img
        src={activeCenterLogo}
        alt="Portal Center Emblem"
        className="h-24 md:h-[116px] w-auto object-contain mx-auto mb-3 mt-2 sm:mt-0"
        style={{ filter: 'drop-shadow(0 8px 16px rgba(15, 23, 42, 0.14))' }}
      />

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight">
        <span className="font-extrabold text-[#D32F2F]">P</span>adhiOrugallu{' '}
        <span className="font-extrabold text-[#D32F2F]">E</span>xam{' '}
        <span className="font-extrabold text-[#D32F2F]">S</span>imulator
      </h1>
      <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-700">
        NCC Cert ABC Exam Portal : Prepared by 10 Telangana Bn NCC, Warangal Gp
      </p>
    </header>
  );
}
