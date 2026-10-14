import React from 'react';
import { Link } from 'react-router-dom';
import { LogIn, Loader2 } from 'lucide-react';
import ItemForm from '../components/forms/ItemForm';
import { useItems } from '../hooks/useItems';
import { useAuth } from '../hooks/useAuth';
import { Card } from '../components/ui/Card';
import Button from '../components/ui/Button';

export const NewLostItemPage = () => {
  const { isAuthenticated, user, isLoading } = useAuth();
  const { addLostItem, findMatchesForLostItem } = useItems();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-ldce-700 mb-3" />
        <p className="text-sm font-medium text-slate-600">Checking authorization...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto my-16 px-4">
        <Card className="text-center p-8 border border-slate-200 shadow-sm bg-white">
          <div className="w-14 h-14 bg-rose-50 text-rose-700 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-200">
            <LogIn className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Login Required
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            You need to log in to your account before you can report a lost item.
          </p>
          <Link to="/login">
            <Button id="login-required-btn" variant="primary" size="md" className="w-full">
              Login
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const handleCreateLostItem = async (itemPayload) => {
    const created = await addLostItem(itemPayload);
    const matches = findMatchesForLostItem(created);
    return {
      createdItem: created,
      matches
    };
  };

  return (
    <ItemForm
      mode="lost"
      onSubmitItem={handleCreateLostItem}
    />
  );
};

export default NewLostItemPage;
