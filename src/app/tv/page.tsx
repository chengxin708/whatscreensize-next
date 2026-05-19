import { redirect } from 'next/navigation';

interface Props {
  searchParams: Promise<{ d?: string }>;
}

export default async function TVIndexPage({ searchParams }: Props) {
  const { d } = await searchParams;
  redirect(d ? `/tv/65?d=${d}` : '/tv/65');
}
