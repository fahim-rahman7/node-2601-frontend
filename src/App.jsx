import AppRoutes from './routes/AppRoutes';
import SocketManager from './components/SocketManager';

function App() {
  return (
    <>
    <SocketManager/>
    <AppRoutes />
    </>
  );
}

export default App;