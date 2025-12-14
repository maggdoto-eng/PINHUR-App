import React from 'react';
import Index from './Index';

/**
 * Home screen: alias of Index for clarity in routing and navigation.
 * If you later want to differentiate Home vs Index (web), you can edit here.
 */
const Home: React.FC = () => {
  return <Index />;
};

export default Home;
