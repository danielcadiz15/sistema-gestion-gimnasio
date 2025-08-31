import React from 'react';

interface ErrorFallbackProps {
  error?: Error;
  resetErrorBoundary?: () => void;
  componentStack?: string;
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  resetErrorBoundary,
  componentStack
}) => {
  return (
    <div className="error-fallback">
      <div className="error-content">
        <div className="error-icon">🚨</div>
        <h2>Error en la aplicación</h2>
        <p>Se ha producido un error inesperado. Por favor, intenta una de las siguientes opciones:</p>

        <div className="error-actions">
          <button
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Recargar página
          </button>

          {resetErrorBoundary && (
            <button
              className="btn btn-secondary"
              onClick={resetErrorBoundary}
            >
              Intentar de nuevo
            </button>
          )}

          <button
            className="btn btn-info"
            onClick={() => window.history.back()}
          >
            Volver atrás
          </button>
        </div>

        {process.env.NODE_ENV === 'development' && error && (
          <details className="error-details">
            <summary>Detalles del error (solo desarrollo)</summary>
            <div className="error-info">
              <h4>Mensaje de error:</h4>
              <pre className="error-message">{error.message}</pre>

              {componentStack && (
                <>
                  <h4>Stack del componente:</h4>
                  <pre className="error-stack">{componentStack}</pre>
                </>
              )}

              {error.stack && (
                <>
                  <h4>Stack trace:</h4>
                  <pre className="error-stack">{error.stack}</pre>
                </>
              )}
            </div>
          </details>
        )}
      </div>
    </div>
  );
};

export default ErrorFallback; 