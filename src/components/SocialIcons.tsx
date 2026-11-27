import type { SocialNetworkId } from '../types';

export function SocialNetworkIcon({
  id,
  className = 'w-5 h-5',
}: {
  id: SocialNetworkId;
  className?: string;
}) {
  switch (id) {
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M20.665 3.717L2.935 10.554c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z"
            fill="currentColor"
          />
        </svg>
      );
    case 'vk':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M12.785 16.241s.288-.032.436-.194c.136-.148.132-.427.132-.427s-.02-1.304.587-1.496c.597-.19 1.363 1.26 2.176 1.816.615.421 1.082.329 1.082.329l2.174-.03s1.137-.07.598-.964c-.044-.073-.314-.661-1.618-1.869-1.365-1.264-1.182-1.06.462-3.247.999-1.331 1.399-2.144 1.274-2.491-.12-.332-.855-.244-.855-.244l-2.447.015s-.181-.025-.316.056c-.132.079-.217.262-.217.262s-.388 1.031-.905 1.908c-1.09 1.85-1.526 1.948-1.705 1.833-.416-.268-.312-1.078-.312-1.653 0-1.797.272-2.546-.53-2.74-.266-.064-.462-.107-1.143-.114-.874-.009-1.613.003-2.032.208-.278.136-.493.44-.362.457.161.022.526.098.72.361.25.339.241 1.1.241 1.1s.144 2.104-.336 2.365c-.329.179-.78-.186-1.749-1.856-.496-.856-.871-1.803-.871-1.803s-.072-.177-.201-.271c-.156-.114-.374-.151-.374-.151l-2.326.015s-.349.01-.477.161c-.114.135-.009.414-.009.414s1.823 4.264 3.887 6.413c1.894 1.972 4.043 1.842 4.043 1.842h.974z"
            fill="currentColor"
          />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            stroke="currentColor"
            strokeWidth="1.9"
          />
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="17.25" cy="6.75" r="1.25" fill="currentColor" />
        </svg>
      );
    case 'ok':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="7.5" r="3.4" stroke="currentColor" strokeWidth="1.9" />
          <path
            d="M7.5 13.8c1.3.95 2.85 1.45 4.5 1.45s3.2-.5 4.5-1.45M12 15.25l-3.6 4.5M12 15.25l3.6 4.5"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'forum':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <line x1="8" y1="8" x2="16" y2="8" />
          <line x1="8" y1="12" x2="14" y2="12" />
        </svg>
      );
  }
}
