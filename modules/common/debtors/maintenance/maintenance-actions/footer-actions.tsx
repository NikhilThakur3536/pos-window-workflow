import type React from 'react';
import { Button } from '@/components/ui/button';

interface FooterActionsProps {
    onShowHints: () => void;
    onAccept: () => void;
}

const FooterActions: React.FC<FooterActionsProps> = ({ onShowHints, onAccept }) => {
    return (
        <div className="flex justify-end gap-2 border-t border-gray-200 p-4">
            <Button
                type="button"
                onClick={onShowHints}
                className="cursor-pointer bg-blue-500 text-white hover:bg-blue-600"
            >
                Show Hints
            </Button>
            <Button
                type="submit"
                onClick={onAccept}
                className="cursor-pointer bg-green-500 text-white hover:bg-green-600"
            >
                Accept
            </Button>
        </div>
    );
};

export default FooterActions;
