import Hero from './home/Hero.jsx';
import Demo from './home/Demo.jsx';
import BodyMap from './home/BodyMap.jsx';
import Report from './home/Report.jsx';
import Places from './home/Places.jsx';
import { Cta, Features, Inclusive, Steps, Ticker } from './home/Sections.jsx';
import '../styles/home.css';

// The hero only holds the purpose and the actions; the example desk check
// comes right after it, one scroll down.
export default function Home() {
  return (
    <>
      <Hero />
      <Demo />
      <Ticker />
      <Steps />
      <BodyMap />
      <Features />
      <Report />
      <Places />
      <Inclusive />
      <Cta />
    </>
  );
}
