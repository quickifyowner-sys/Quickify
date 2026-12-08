import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp } from 'lucide-react';

interface BackToTopButtonProps {
  hasWhatsApp?: boolean;
  isCartPopupVisible?: boolean;
}

export const BackToTopButton: React.FC<BackToTopButtonProps> = ({
  hasWhatsApp = true,
  isCartPopupVisible = false,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 500) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Check initial scroll position
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          key="back-to-top-button"
          type="button"
          initial={{ opacity: 0, scale: 0.5, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 20 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={scrollToTop}
          className={`fixed ${
            isCartPopupVisible ? 'bottom-40 sm:bottom-44' : 'bottom-4 sm:bottom-5'
          } right-4 sm:right-6 z-[99998] w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-slate-900/90 hover:bg-slate-900 text-white backdrop-blur-md shadow-xl border border-slate-700/60 hidden md:flex items-center justify-center transition-all cursor-pointer group hover:brightness-110 active:scale-95`}
          title="Back to Top"
          aria-label="Back to Top"
        >
          <ArrowUp className="w-5 h-5 group-hover:-translate-y-0.5 transition-transform text-blue-400" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};
