import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Star } from 'lucide-react';
import { GlassCard, SkeletonCard } from '../ui';
import { api } from '../../services/api';

export default function PublicTestimonialsBlock() {
  const prefersReducedMotion = useReducedMotion();
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/public/testimonials')
      .then((res) => {
        if (!active) return;
        const list = res.data?.data?.testimonials;
        setTestimonials(Array.isArray(list) ? list.slice(0, 4) : []);
      })
      .catch(() => {
        if (active) setTestimonials([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  // Hide the entire block if no eligible public feedbacks exist
  if (testimonials.length === 0) return null;

  return (
    <div className="mt-14">
      <div className="mb-7 text-center">
        <h3 className="font-serif text-2xl font-bold text-slate-800 sm:text-3xl">
          What our students say
        </h3>
        <p className="mt-1.5 text-sm text-slate-600">
          Verified reviews shared with permission by our students.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {testimonials.map((t, idx) => (
          <motion.div
            key={t._id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: prefersReducedMotion ? 0 : idx * 0.06 }}
            whileHover={prefersReducedMotion ? undefined : { y: -4 }}
          >
            <GlassCard hover className="flex h-full flex-col justify-between p-5">
              <div className="space-y-3">
                <div className="flex items-center gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= t.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-slate-700">“{t.message}”</p>
              </div>
              <div className="mt-4 border-t border-slate-200/70 pt-3">
                <p className="text-sm font-bold text-slate-800">{t.firstName}</p>
                <p className="text-xs font-medium text-blue-600">Class {t.class}</p>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
