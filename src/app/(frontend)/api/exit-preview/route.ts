import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

export async function GET() {
  try {
    (await draftMode()).disable();
  } catch {
    return new Response('Could not leave preview', { status: 500 });
  }

  // Outside the try: `redirect` works by throwing.
  redirect('/');
}
